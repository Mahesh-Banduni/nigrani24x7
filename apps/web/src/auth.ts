import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { loginSchema, type SystemRole } from "@nigrani24x7/shared";

declare global {
  interface CloudflareEnv {
    AUTH_API: {
      fetch(request: Request): Promise<Response>;
    };
  }
}

const API_BASE_URL =
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8787";

async function fetchApi(
  url: string,
  init: RequestInit
): Promise<Response> {
  if (process.env.NODE_ENV === "production") {
    const { env } = await getCloudflareContext({ async: true });
    return env.AUTH_API.fetch(new Request(url, init));
  }

  return fetch(url, init);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    newUser: "/register",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
        });

        if (!parsed.success) {
          console.error(
            "[auth] Invalid credentials fields:",
            parsed.error.issues.map(({ path, code }) => ({
              path,
              code,
            }))
          );
          return null;
        }

        const loginUrl = `${API_BASE_URL}/api/v1/auth/login`;
        try {
          const res = await fetchApi(loginUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(parsed.data),
          });

          const responseData = await res.json().catch(() => null);
          if (res.status === 401) {
            console.warn("[auth] Invalid email or password");
            return null;
          }
          if (!res.ok) {
            console.error("[auth] API login rejected:", {
              requestUrl: loginUrl,
              responseUrl: res.url,
              status: res.status,
              error:
                typeof responseData?.error === "string"
                  ? responseData.error
                  : undefined,
            });
            return null;
          }

          const data = responseData as {
            user?: {
              id: string;
              name: string;
              email: string;
              systemRole?: SystemRole;
            };
          } | null;
          if (!data?.user?.id) {
            console.error("[auth] API login response missing user id");
            return null;
          }

          const setCookieHeaders =
            typeof res.headers.getSetCookie === "function"
              ? res.headers.getSetCookie()
              : [res.headers.get("set-cookie")].filter(
                  (value): value is string => Boolean(value)
                );
          const apiSessionToken = setCookieHeaders
            .flatMap((header) => header.split(/,(?=\s*[\w-]+=)/))
            .map((header) => {
              const match = header.match(
                /(?:^|[;,]\s*)pm_session=([^;,\s]+)/
              );
              return match?.[1];
            })
            .find(Boolean);
          if (!apiSessionToken) {
            console.error("[auth] API login response missing session cookie");
            return null;
          }

          return {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            systemRole:
              data.user.systemRole === "super_admin" ? "super_admin" : "user",
            apiSessionToken,
          };
        } catch (error) {
          console.error("[auth] API login request failed:", {
            apiBaseUrl: API_BASE_URL,
            errorName:
              error instanceof Error ? error.name : "UnknownError",
            errorMessage:
              error instanceof Error ? error.message : "Unknown error",
          });
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.systemRole = user.systemRole ?? "user";
        token.apiSessionToken = user.apiSessionToken;
        return token;
      }
      if (trigger === "update" && session?.user) {
        token.id = session.user.id ?? token.id;
        token.systemRole =
          session.user.systemRole ?? token.systemRole;
      }
      return token;
    },
    async session({ session, token }) {
      if (!token?.id) {
        return session;
      }
      if (session.user) {
        session.user.id = (token.id as string) ?? "";
        session.user.systemRole =
          (token.systemRole ?? "user") as SystemRole;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }
      if (url.startsWith(baseUrl)) {
        return url;
      }
      return baseUrl;
    },
  },
});

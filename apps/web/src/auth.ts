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

async function fetchApi(url: string, init: RequestInit): Promise<Response> {
  if (process.env.NODE_ENV === "production") {
    const { env } = await getCloudflareContext({ async: true });
    return env.AUTH_API.fetch(new Request(url, init));
  }

  return fetch(url, init);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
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
      // async authorize(credentials) {
      //   const parsed = loginSchema.safeParse(credentials);
      //   if (!parsed.success) {
      //     console.error(
      //       "[auth] Credentials callback received invalid fields:",
      //       parsed.error.issues.map(({ path, code }) => ({ path, code }))
      //     );
      //     return null;
      //   }

      //   try {
      //     const loginUrl = `${API_BASE_URL}/api/v1/auth/login`;

      //     const res = await fetch(loginUrl, {
      //       method: "POST",
      //       headers: {
      //         "Content-Type": "application/json",
      //       },
      //       body: JSON.stringify(parsed.data),
      //     });

      //     const responseData = await res.json().catch(() => null);

      //     console.log("[auth] response:", responseData);

      //     if (res.status === 401) {
      //       console.warn("[auth] API login rejected: Invalid credentials");
      //       return null;
      //     }

      //     if (!res.ok) {
      //       const data = (await res.json().catch(() => null)) as {
      //         error?: unknown;
      //       } | null;
      //       console.error("[auth] API login rejected:", {
      //         requestUrl: loginUrl,
      //         responseUrl: res.url,
      //         status: res.status,
      //         error:
      //           typeof data?.error === "string" ? data.error : undefined,
      //       });
      //       return null;
      //     }

      //     const data = (await res.json()) as {
      //       user?: {
      //         id: string;
      //         name: string;
      //         email: string;
      //         systemRole?: SystemRole;
      //       };
      //     };

      //     if (!data.user?.id) {
      //       console.error("[auth] API login response missing user id");
      //       return null;
      //     }

      //     return {
      //       id: data.user.id,
      //       name: data.user.name,
      //       email: data.user.email,
      //       systemRole: data.user.systemRole ?? "user",
      //     };
      //   } catch (error) {
      //     console.error("[auth] API login request failed:", {
      //       apiBaseUrl: API_BASE_URL,
      //       errorName: error instanceof Error ? error.name : "UnknownError",
      //       errorMessage:
      //         error instanceof Error ? error.message : "Unknown error",
      //     });
      //     return null;
      //   }
      // },

      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
      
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
        
          // Read response body ONLY ONCE
          const responseData = await res.json().catch(() => null);
        
          console.log("[auth] API response:", {
            status: res.status,
            data: responseData,
          });
        
          // Invalid credentials
          if (res.status === 401) {
            console.warn("[auth] Invalid email or password");
            return null;
          }
        
          // Other API errors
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
        
          // Successful login
          const data = responseData as {
            user?: {
              id: string;
              name: string;
              email: string;
              systemRole?: SystemRole;
            };
          } | null;
        
          if (!data?.user?.id) {
            console.error(
              "[auth] API login response missing user id"
            );
            return null;
          }
        
          return {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            systemRole: data.user.systemRole ?? "user",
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
      }

    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.systemRole = (user.systemRole ?? "user") as SystemRole;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? "";
        session.user.systemRole = (token.systemRole ?? "user") as SystemRole;
      }
      return session;
    },
  },
});

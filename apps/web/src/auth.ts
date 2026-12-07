import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema, type SystemRole } from "@nigrani24x7/shared";

const API_BASE_URL =
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8787";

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
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          console.error(
            "[auth] Credentials callback received invalid fields:",
            parsed.error.issues.map(({ path, code }) => ({ path, code }))
          );
          return null;
        }

        try {
          const loginUrl = `${API_BASE_URL}/api/v1/auth/login`;
          const res = await fetch(loginUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });

          if (!res.ok) {
            const data = (await res.json().catch(() => null)) as {
              error?: unknown;
            } | null;
            console.error("[auth] API login rejected:", {
              requestUrl: loginUrl,
              responseUrl: res.url,
              status: res.status,
              error:
                typeof data?.error === "string" ? data.error : undefined,
            });
            return null;
          }

          const data = (await res.json()) as {
            user?: {
              id: string;
              name: string;
              email: string;
              systemRole?: SystemRole;
            };
          };

          if (!data.user?.id) {
            console.error("[auth] API login response missing user id");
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
            errorName: error instanceof Error ? error.name : "UnknownError",
            errorMessage:
              error instanceof Error ? error.message : "Unknown error",
          });
          return null;
        }
      },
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

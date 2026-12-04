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
        if (!parsed.success) return null;

        try {
          const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });

          if (!res.ok) return null;

          const data = (await res.json()) as {
            user?: {
              id: string;
              name: string;
              email: string;
              systemRole?: SystemRole;
            };
          };

          if (!data.user?.id) return null;

          return {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            systemRole: data.user.systemRole ?? "user",
          };
        } catch {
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

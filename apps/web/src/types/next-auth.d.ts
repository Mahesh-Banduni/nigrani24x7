import type { DefaultSession } from "next-auth";
import type { SystemRole } from "@nigrani24x7/shared";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      systemRole: SystemRole;
    } & DefaultSession["user"];
  }

  interface User {
    systemRole?: SystemRole;
    apiSessionToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    systemRole?: SystemRole;
    apiSessionToken?: string;
  }
}

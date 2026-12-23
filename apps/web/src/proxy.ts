import { NextResponse } from "next/server";
import { auth } from "@/auth";

const PUBLIC_PAGE_ROUTES = new Set([
  "/",
  "/features",
  "/pricing",
  "/about",
  "/contact",
  "/login",
  "/register",
]);
const PUBLIC_API_PREFIXES = [
  "/api/auth",
  "/api/health",
  "/api/public",
  "/api/v1/auth/login",
  "/api/v1/auth/register",
  "/api/v1/plans",
];

const PRIVATE_PAGE_PREFIXES = [
  "/dashboard",
  "/monitors",
  "/incidents",
  "/notifications",
  "/analytics",
  "/team",
  "/billing",
  "/settings",
  "/admin",
];

function getRootDomains(): Set<string> {
  const configured = (
    process.env.APP_ROOT_DOMAINS ??
    process.env.NEXT_PUBLIC_APP_DOMAIN ??
    ""
  )
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/:\d+$/, ""))
    .filter(Boolean);

  return new Set(["localhost", "127.0.0.1", ...configured]);
}

function isCustomDomain(hostHeader: string | null): string | null {
  if (!hostHeader) return null;
  const hostname = hostHeader.toLowerCase().replace(/:\d+$/, "");
  if (!hostname) return null;

  const rootDomains = getRootDomains();
  if (rootDomains.has(hostname)) return null;
  if (hostname.endsWith(".workers.dev") || hostname.endsWith(".vercel.app")) {
    return null;
  }

  return hostname;
}

function isPublicPage(pathname: string): boolean {
  if (PUBLIC_PAGE_ROUTES.has(pathname)) return true;
  if (pathname.startsWith("/sites/")) return true;
  return false;
}

function isPublicApi(pathname: string): boolean {
  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isPrivatePage(pathname: string): boolean {
  return PRIVATE_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function withSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  return res;
}

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;

  // 1. Custom domain rewrite to site pages (when accessed via a non-root custom domain)
  const customDomain = isCustomDomain(req.headers.get("host"));
  if (
    customDomain &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    !pathname.startsWith("/sites/")
  ) {
    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = `/sites/${customDomain}${pathname === "/" ? "" : pathname}`;
    return withSecurityHeaders(NextResponse.rewrite(rewriteUrl));
  }

  // 2. API route protection
  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname)) {
      return withSecurityHeaders(NextResponse.next());
    }

    if (!req.auth?.user) {
      return withSecurityHeaders(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      );
    }

    if (
      pathname.startsWith("/api/admin/") &&
      req.auth.user.systemRole !== "super_admin"
    ) {
      return withSecurityHeaders(
        NextResponse.json(
          { error: "Forbidden: super admin access required" },
          { status: 403 }
        )
      );
    }

    return withSecurityHeaders(NextResponse.next());
  }

  // 3. Public pages (redirect authenticated users away from /login and /register)
  if (isPublicPage(pathname)) {
    if (
      req.auth?.user &&
      (pathname === "/login" || pathname === "/register")
    ) {
      const target =
        req.auth.user.systemRole === "super_admin" ? "/admin" : "/dashboard";
      return withSecurityHeaders(
        NextResponse.redirect(new URL(target, req.url))
      );
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // 4. Private pages & Admin RBAC
  if (isPrivatePage(pathname)) {
    if (!req.auth?.user) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return withSecurityHeaders(NextResponse.redirect(loginUrl));
    }

    if (
      (pathname === "/admin" || pathname.startsWith("/admin/")) &&
      req.auth.user.systemRole !== "super_admin"
    ) {
      return withSecurityHeaders(
        NextResponse.redirect(new URL("/dashboard", req.url))
      );
    }
  }

  return withSecurityHeaders(NextResponse.next());
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

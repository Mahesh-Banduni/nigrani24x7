import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getToken } from "next-auth/jwt";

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

async function proxyApiRequest(request: Request): Promise<Response> {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    secureCookie: process.env.NODE_ENV === "production",
  });

  const requestUrl = new URL(request.url);
  const publicApiPaths = new Set([
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/plans",
  ]);

  if (!token?.apiSessionToken && !publicApiPaths.has(requestUrl.pathname)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const headers = new Headers(request.headers);
  headers.delete("cookie");
  headers.delete("host");
  headers.delete("content-length");

  if (typeof token?.apiSessionToken === "string") {
    headers.set("Cookie", `pm_session=${token.apiSessionToken}`);
  }

  const upstreamUrl = `${API_BASE_URL.replace(/\/+$/, "")}${requestUrl.pathname}${requestUrl.search}`;
  const init: RequestInit = {
    method: request.method,
    headers,
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const upstream =
    process.env.NODE_ENV === "production"
      ? await (await getCloudflareContext({ async: true })).env.AUTH_API.fetch(
          new Request(upstreamUrl, init)
        )
      : await fetch(upstreamUrl, init);

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("set-cookie");
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export {
  proxyApiRequest as DELETE,
  proxyApiRequest as GET,
  proxyApiRequest as PATCH,
  proxyApiRequest as POST,
};

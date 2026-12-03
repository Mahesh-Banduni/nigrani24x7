const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

const ALLOWED_PORTS = new Set(["", "80", "443"]);

function parseIpv4(host: string): number[] | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

function isBlockedIpv4(octets: number[]): boolean {
  const [a, b] = octets;
  if (a === undefined || b === undefined) return true;

  // 0.0.0.0/8 (unspecified / "this" network)
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC1918 private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local & cloud metadata 169.254.169.254)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC1918 private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16 (RFC1918 private)
  if (a === 192 && b === 168) return true;
  // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved/broadcast)
  if (a >= 224) return true;

  return false;
}

function isBlockedIpv6(host: string): boolean {
  const normalized = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
  if (normalized.startsWith("::ffff:")) {
    const v4Part = normalized.slice("::ffff:".length);
    const octets = parseIpv4(v4Part);
    if (octets && isBlockedIpv4(octets)) return true;
  }
  // Unique local fc00::/7 (fc.. or fd..)
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;
  // Link-local fe80::/10 (fe80..febf)
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;

  return false;
}

export interface UrlValidationResult {
  ok: true;
  url: URL;
}

export interface UrlValidationError {
  ok: false;
  reason: string;
}

/**
 * Validates a target URL for SSRF safety before storing or fetching.
 */
export function validateTargetUrl(
  rawUrl: string
): UrlValidationResult | UrlValidationError {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid URL format" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "Only http and https protocols are allowed" };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "URLs must not embed credentials" };
  }

  if (!ALLOWED_PORTS.has(parsed.port)) {
    return { ok: false, reason: "Custom ports are not allowed" };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname)) {
    return { ok: false, reason: "Blocked hostname" };
  }

  if (hostname.endsWith(".internal") || hostname.endsWith(".local")) {
    return { ok: false, reason: "Internal or local domains are not allowed" };
  }

  const ipv4 = parseIpv4(hostname);
  if (ipv4 && isBlockedIpv4(ipv4)) {
    return { ok: false, reason: "Blocked private or reserved IPv4 address" };
  }

  if (hostname.includes(":") && isBlockedIpv6(hostname)) {
    return { ok: false, reason: "Blocked private or reserved IPv6 address" };
  }

  return { ok: true, url: parsed };
}

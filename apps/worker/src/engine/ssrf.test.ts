import { describe, it, expect } from "vitest";
import { validateTargetUrl } from "./ssrf.js";

describe("validateTargetUrl (SSRF protection)", () => {
  it("allows valid public HTTP/HTTPS URLs", () => {
    expect(validateTargetUrl("https://example.com/health").ok).toBe(true);
    expect(validateTargetUrl("http://api.example.org:80/v1/ping").ok).toBe(true);
  });

  it("blocks non-HTTP protocols", () => {
    expect(validateTargetUrl("ftp://example.com").ok).toBe(false);
    expect(validateTargetUrl("file:///etc/passwd").ok).toBe(false);
  });

  it("blocks localhost, internal domains, and metadata endpoints", () => {
    expect(validateTargetUrl("http://localhost:3000").ok).toBe(false);
    expect(validateTargetUrl("http://127.0.0.1/admin").ok).toBe(false);
    expect(validateTargetUrl("http://169.254.169.254/latest/meta-data").ok).toBe(
      false
    );
    expect(validateTargetUrl("http://metadata.google.internal").ok).toBe(false);
    expect(validateTargetUrl("http://db.internal/status").ok).toBe(false);
  });

  it("blocks RFC1918 private IPv4 and loopback/ULA IPv6 ranges", () => {
    expect(validateTargetUrl("http://10.0.0.1").ok).toBe(false);
    expect(validateTargetUrl("http://172.16.5.4").ok).toBe(false);
    expect(validateTargetUrl("http://192.168.1.1").ok).toBe(false);
    expect(validateTargetUrl("http://[::1]/").ok).toBe(false);
    expect(validateTargetUrl("http://[fc00::1]/").ok).toBe(false);
    expect(validateTargetUrl("http://[fe80::1]/").ok).toBe(false);
  });

  it("blocks custom ports and embedded credentials", () => {
    expect(validateTargetUrl("https://example.com:8443/api").ok).toBe(false);
    expect(validateTargetUrl("https://user:pass@example.com").ok).toBe(false);
  });
});

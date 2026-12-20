import { describe, expect, it } from "vitest";
import { CACHE_CONTROL_CONTENT_HTML, withHtmlPageHeaders } from "./pageHeaders";

function html(init: ResponseInit = {}): Response {
  return new Response("<!doctype html>", {
    status: 200,
    ...init,
    headers: { "Content-Type": "text/html", ...(init.headers ?? {}) },
  });
}

describe("withHtmlPageHeaders", () => {
  it("adds Vary: Accept and a public Cache-Control to cacheable pages", async () => {
    const res = withHtmlPageHeaders(html(), { cacheable: true });
    expect(res.headers.get("Vary")).toBe("Accept");
    expect(res.headers.get("Cache-Control")).toBe(CACHE_CONTROL_CONTENT_HTML);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("<!doctype html>");
  });

  it("makes cached HTML revalidate so it never outlives a deploy's assets", () => {
    expect(CACHE_CONTROL_CONTENT_HTML).toMatch(/max-age=0/);
    expect(CACHE_CONTROL_CONTENT_HTML).toMatch(/must-revalidate/);
    expect(CACHE_CONTROL_CONTENT_HTML).not.toMatch(/s-maxage/);
  });

  it("only adds Vary for pages that are not cacheable", () => {
    const res = withHtmlPageHeaders(html(), { cacheable: false });
    expect(res.headers.get("Vary")).toBe("Accept");
    expect(res.headers.has("Cache-Control")).toBe(false);
  });

  it("never caches error responses", () => {
    const res = withHtmlPageHeaders(html({ status: 404 }), { cacheable: true });
    expect(res.status).toBe(404);
    expect(res.headers.has("Cache-Control")).toBe(false);
  });

  it("keeps a Cache-Control set by the page", () => {
    const res = withHtmlPageHeaders(
      html({ headers: { "Cache-Control": "no-store" } }),
      { cacheable: true },
    );
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("appends Accept to an existing Vary without duplicating it", () => {
    const res = withHtmlPageHeaders(
      html({ headers: { Vary: "Accept-Encoding" } }),
      { cacheable: false },
    );
    expect(res.headers.get("Vary")).toBe("Accept-Encoding, Accept");

    const already = html({ headers: { Vary: "accept" } });
    expect(withHtmlPageHeaders(already, { cacheable: false })).toBe(already);
  });
});

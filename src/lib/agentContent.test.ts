import { describe, expect, it } from "vitest";
import {
  acceptsJson,
  acceptsMarkdown,
  buildAgentModePayload,
  normalizePathname,
  renderAboutMarkdown,
  renderAgentModeJson,
  renderAgentModeMarkdown,
  renderContactMarkdown,
  renderHomeMarkdown,
  renderNotFoundMarkdown,
  renderPrivacyMarkdown,
} from "./agentContent";

describe("acceptsMarkdown", () => {
  it("returns true for explicit text/markdown", () => {
    expect(acceptsMarkdown("text/markdown")).toBe(true);
    expect(acceptsMarkdown("text/markdown; charset=utf-8")).toBe(true);
    expect(acceptsMarkdown("text/markdown;q=1.0, text/html;q=0.8")).toBe(true);
    expect(acceptsMarkdown("text/html;q=0.9, text/markdown;q=0.9")).toBe(true);
  });

  it("returns false for browser defaults or higher HTML preference", () => {
    expect(acceptsMarkdown(null)).toBe(false);
    expect(acceptsMarkdown("")).toBe(false);
    expect(
      acceptsMarkdown(
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      ),
    ).toBe(false);
    expect(acceptsMarkdown("*/*")).toBe(false);
    expect(acceptsMarkdown("text/html, text/markdown;q=0.5")).toBe(false);
    expect(acceptsMarkdown("text/markdown;q=0")).toBe(false);
  });
});

describe("acceptsJson", () => {
  it("returns true when application/json is explicitly preferred", () => {
    expect(acceptsJson("application/json")).toBe(true);
    expect(acceptsJson("application/json, text/markdown;q=0.5")).toBe(true);
  });

  it("returns false when HTML or Markdown is preferred or absent", () => {
    expect(acceptsJson(null)).toBe(false);
    expect(acceptsJson("text/html,application/xhtml+xml,*/*;q=0.8")).toBe(
      false,
    );
    expect(acceptsJson("text/markdown, application/json;q=0.5")).toBe(false);
    expect(acceptsJson("application/json;q=0")).toBe(false);
  });
});

describe("normalizePathname", () => {
  it("removes trailing slash except for root", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/about/")).toBe("/about");
    expect(normalizePathname("/privacy")).toBe("/privacy");
  });
});

describe("markdown and agent renderers", () => {
  it("renders substantive markdown for home and trust anchor pages", () => {
    for (const content of [
      renderHomeMarkdown(),
      renderAboutMarkdown(),
      renderContactMarkdown(),
      renderPrivacyMarkdown(),
    ]) {
      expect(content.startsWith("# ")).toBe(true);
      expect(content.length).toBeGreaterThan(500);
    }
  });

  it("renders a helpful 404 markdown body with discovery links", () => {
    const md = renderNotFoundMarkdown("/missing-page");
    expect(md).toContain("/missing-page");
    expect(md).toContain("https://rnit.co/llms.txt");
    expect(md).toContain("https://rnit.co/sitemap.xml");
    expect(md.length).toBeGreaterThanOrEqual(100);
  });

  it("renders valid structured agent mode JSON and Markdown", () => {
    const payload = buildAgentModePayload();
    expect(payload.authentication.required).toBe(false);
    expect(payload.endpoints.some((e) => e.path === "/api/nit/{nit}")).toBe(
      true,
    );

    const parsed = JSON.parse(renderAgentModeJson());
    expect(parsed.name).toBe("rnit.co");

    const md = renderAgentModeMarkdown();
    expect(md).toContain("## API Endpoints");
    expect(md).toContain("## Authentication");
    expect(md).toContain("## Capabilities");
  });
});

describe("privacy statements about natural-person numbers", () => {
  // Direct /<number> links are server-rendered, so no statement may claim
  // that cédulas never reach the server.
  const forbidden = [
    /Cálculo local módulo 11 \| Nunca/,
    /Never\. Processed locally/,
  ];

  it("distinguishes the search box from direct links in the privacy page", () => {
    const md = renderPrivacyMarkdown();
    for (const pattern of forbidden) expect(md).not.toMatch(pattern);
    expect(md).not.toContain("No se realiza ninguna petición de red");
    expect(md).toContain("buscador");
    expect(md).toContain("rnit.co/<número>");
    expect(md).toContain("registros técnicos");
  });

  it("does the same in the home page Markdown", () => {
    const md = renderHomeMarkdown();
    for (const pattern of forbidden) expect(md).not.toMatch(pattern);
    expect(md).toContain("rnit.co/<número>");
  });

  it("does the same in the agent mode payload", () => {
    const { naturalPersonLookups } = buildAgentModePayload().privacy;
    expect(naturalPersonLookups).not.toMatch(/^Never\./);
    expect(naturalPersonLookups).toContain("search box");
    expect(naturalPersonLookups).toContain("rnit.co/{number}");
    expect(naturalPersonLookups).toContain("Cloudflare");
    expect(renderAgentModeMarkdown()).toContain(naturalPersonLookups);
  });
});

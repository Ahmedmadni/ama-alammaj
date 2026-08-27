import { describe, expect, it } from "bun:test";
import { escapeXml, buildSitemapUrlEntry } from "./sitemap";
import { SITE_URL } from "@/data/site";

describe("escapeXml", () => {
  it("escapes XML-significant characters", () => {
    expect(escapeXml("a & b")).toBe("a &amp; b");
    expect(escapeXml("<tag>")).toBe("&lt;tag&gt;");
    expect(escapeXml(`it's "quoted"`)).toBe("it&apos;s &quot;quoted&quot;");
  });

  it("leaves plain text untouched", () => {
    expect(escapeXml("/blog/strategic-plan-for-small-business")).toBe(
      "/blog/strategic-plan-for-small-business",
    );
  });
});

describe("buildSitemapUrlEntry", () => {
  it("omits lastmod when none is given", () => {
    const entry = buildSitemapUrlEntry("/blog");
    expect(entry).toBe(`  <url>\n    <loc>${SITE_URL}/blog</loc>\n  </url>`);
    expect(entry).not.toContain("<lastmod>");
  });

  it("omits lastmod when it is null or undefined", () => {
    expect(buildSitemapUrlEntry("/blog", null)).not.toContain("<lastmod>");
    expect(buildSitemapUrlEntry("/blog", undefined)).not.toContain("<lastmod>");
  });

  it("includes lastmod when a real date is given", () => {
    const entry = buildSitemapUrlEntry("/blog/some-slug", "2026-08-01T00:00:00.000Z");
    expect(entry).toBe(
      `  <url>\n    <loc>${SITE_URL}/blog/some-slug</loc>\n    <lastmod>2026-08-01T00:00:00.000Z</lastmod>\n  </url>`,
    );
  });

  it("escapes the path when building the loc", () => {
    const entry = buildSitemapUrlEntry("/blog/a&b");
    expect(entry).toContain(`<loc>${SITE_URL}/blog/a&amp;b</loc>`);
  });
});

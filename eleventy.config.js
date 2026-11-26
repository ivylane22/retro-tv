import { HtmlBasePlugin } from "@11ty/eleventy";
import fs from "node:fs";

const site = JSON.parse(fs.readFileSync("src/_data/site.json", "utf8"));
/* GitHub project pages live under /retro-tv/. On a custom domain set site.url to the bare domain and this becomes "/". */
const pathPrefix = new URL(site.url).pathname.replace(/\/?$/, "/");

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  eleventyConfig.addCollection("editorial", (api) =>
    api.getFilteredByGlob("src/articles/*.md").filter((p) => !p.data.draft).sort((a, b) => b.date - a.date));

  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("niceDate", (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  eleventyConfig.addFilter("readingTime", (html) => Math.max(1, Math.round(String(html).replace(/<[^>]+>/g, " ").split(/\s+/).length / 220)));
  eleventyConfig.addFilter("absUrl", (path) => site.url.replace(/\/$/, "") + path);
  eleventyConfig.addFilter("published", (list) => (list || []).filter((c) => c.published && c.verified));

  /* place one block of HTML after the nth paragraph (used for the in-article ad) */
  eleventyConfig.addFilter("afterParagraph", (html, n, insert) => {
    if (!insert || !String(insert).trim()) return html;
    let count = 0;
    return String(html).replace(/<\/p>/g, (m) => (++count === n ? m + insert : m));
  });

  /* Reusable ad slot. Outputs nothing unless ads are enabled, configured, consented (client side) and the page is allowed to carry ads. */
  eleventyConfig.addShortcode("adSlot", function (name, monetizable, m) {
    const slot = m && m.slots && m.slots[name];
    if (!m || !slot || !slot.enabled) return "";
    const live = m.enabled && m.adsenseClient && slot.adSlotId && monetizable;
    if (live) {
      const layout = slot.layout ? ` data-ad-layout="${slot.layout}"` : "";
      return `<aside class="ad ad-${name}" data-slot="${name}" aria-label="Advertisement" hidden>
  <span class="ad-label">Advertisement</span>
  <ins class="adsbygoogle" style="display:block" data-ad-client="${m.adsenseClient}" data-ad-slot="${slot.adSlotId}" data-ad-format="${slot.format}"${layout} data-full-width-responsive="true"></ins>
</aside>`;
    }
    if (m.showPlaceholders) {
      return `<aside class="ad ad-${name} ad-placeholder" data-slot="${name}" aria-hidden="true"><span class="ad-label">Ad slot: ${slot.label}${monetizable ? "" : " (blocked on this page: stream rights)"}</span></aside>`;
    }
    return "";
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    pathPrefix,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md", "html"],
  };
}

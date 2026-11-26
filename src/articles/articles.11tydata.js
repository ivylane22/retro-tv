/* Every file in src/articles is editorial content. Set draft: true in front matter to keep a piece out of the build, the sitemap and all lists. */
const isPiece = (d) => d.page.inputPath.endsWith(".md");
export default {
  eleventyComputed: {
    /* only Markdown files are articles; index.njk in this folder is the listing page */
    layout: (d) => (isPiece(d) ? "layouts/article.njk" : d.layout),
    ogType: (d) => (isPiece(d) ? "article" : "website"),
    permalink: (d) => (!isPiece(d) ? d.permalink : d.draft ? false : `/articles/${d.page.fileSlug}/`),
    eleventyExcludeFromCollections: (d) => !!d.draft,
    /* original writing can carry ads, unless the piece links into the TV's third-party streams */
    monetizable: (d) => !d.streamLinked || d.monetization.allowOnStreamLinkedPages,
    jsonld: (d) => {
      if (!isPiece(d)) return d.jsonld;
      const base = d.site.url.replace(/\/$/, "");
      const url = base + d.page.url;
      return [{
        "@context": "https://schema.org",
        "@type": d.type === "collection" ? "CollectionPage" : "Article",
        headline: d.title,
        description: d.description,
        datePublished: new Date(d.page.date).toISOString().slice(0, 10),
        dateModified: new Date(d.updated || d.page.date).toISOString().slice(0, 10),
        author: { "@type": "Person", name: d.author || d.site.owner },
        publisher: { "@type": "Organization", name: d.site.name, url: base + "/" },
        image: base + d.site.ogImage,
        mainEntityOfPage: url,
        inLanguage: d.site.language,
      }, {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: base + "/" },
          { "@type": "ListItem", position: 2, name: "Articles", item: base + "/articles/" },
          { "@type": "ListItem", position: 3, name: d.title, item: url },
        ],
      }];
    },
  },
};

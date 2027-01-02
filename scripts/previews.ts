import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DocBlocks } from "../src/doc-blocks";
import { escapeHTML } from "bun";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { registry, type LoadedPage } from "../src/data/types";

// Social crawlers need the article metadata before React runs.
const shell = readFileSync("dist/index.html", "utf8");
const urls = new Set<string>();
function render(route: string, label: string, summary: string, page?: LoadedPage, cover?: string) {
  if (route.split("/").some(part => part === ".." || !/^[\w.-]*$/.test(part))) throw Error(route);
  const file = route.endsWith(".html") ? route : route + "index.html";
  const url = "https://docs.potenfyr.in" + route;
  if (urls.has(url)) throw Error("Duplicate route " + route);
  urls.add(url);
  const title = escapeHTML(label + " · PotenFYR Docs");
  const description = escapeHTML(summary.replace(/\s+/g, " ").trim().slice(0, 175));
  const head = `<title>${title}</title>
    <link rel="canonical" href="${url}">
    <meta name="description" content="${description}">
    <meta property="og:type" content="${route.startsWith("/repo/") ? "article" : "website"}">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">`;
  mkdirSync(dirname("dist" + file), { recursive: true });
  const body = page ? renderToStaticMarkup(createElement(DocBlocks, { blocks: page.blocks, suppressTitle: page.title })) : "";
  const template = cover ? shell.replaceAll('content="https://docs.potenfyr.in/rog.png"', `content="https://docs.potenfyr.in${cover}"`).replace('content="summary"', 'content="summary_large_image"').replace("PotenFYR Studios logo", "Project walkthrough") : shell;
  const html = template.replace('<div id="root"></div>', () => body ? `<div id="root"><main class="mx-auto max-w-3xl p-6"><h1>${escapeHTML(label)}</h1>${body}</main></div>` : '<div id="root"></div>');
  writeFileSync("dist" + file, html.replace(/<title>.*?<\/title>/, () => head));
}

render("/", "Documentation", "Search setup guides, configuration and API references for Minecraft, hosting, security and Discord projects.", undefined, "/walkthrough.png");
render("/repos/", "Project directory", registry.categories.join(" · "), undefined, "/walkthrough.png");
copyFileSync("docs/assets/preview.png", "dist/walkthrough.png");
for (const repo of [...registry.repos,...registry.branches]) {
  const { pages }: { pages: LoadedPage[] } = JSON.parse(readFileSync(`src/data/content/${repo.slug}.json`, "utf8"));
  for (const page of pages) {
    const overview = page.path === repo.default;
    const path = overview ? "" : page.path + (page.path.endsWith(".html") ? "" : "/");
    const label = (overview ? repo.label : page.title + " · " + repo.label) + (repo.parent ? " · " + repo.branch : "");
    const summary = overview ? repo.blurb : page.excerpt.replaceAll("&amp;", "&");
    render(`/repo/${repo.slug}/${path}`, label, summary || repo.blurb, page, repo.cover);
  }
}
if (urls.size !== registry.stats.pages + 2) throw Error("Incomplete preview catalog");
writeFileSync("dist/sitemap.xml", `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(urls, url => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>`);
console.log("Generated", urls.size, "link previews");

const catalog = JSON.parse(readFileSync(".vite/catalog.json", "utf8"));
for (const { slug, files } of [...catalog,...JSON.parse(readFileSync(".vite/branches.json","utf8"))]) {
  for (const file of files) {
    const path = `showcase/${slug}/${file}`;
    mkdirSync(dirname("dist/" + path), { recursive: true });
    copyFileSync(".vite/" + path, "dist/" + path);
  }
}
writeFileSync("dist/catalog.json", JSON.stringify(catalog, null, 2));

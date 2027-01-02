<!-- markdownlint-disable -->
<p align="center"><img src="docs/assets/logo.png" width="88" height="88" alt="docs logo"></p>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:4fa3ec,55:b6dcff,100:0a0d14&height=200&section=header&text=PotenFYR%20Docs&fontSize=50&fontColor=ffffff&fontAlignY=35&desc=The%20unified%20documentation%20engine%20for%20every%20public%20PotenFYR-Studios%20repo&descSize=17&descAlignY=56&animation=twinkling" width="100%" alt="PotenFYR Docs banner"/>

[![Typing SVG](https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=18&pause=1300&color=4FA3EC&center=true&vCenter=true&width=760&lines=One+engine+%C2%B7+public+project+guides;Served+from+docs.potenfyr.in;Vite+%2B+React+%2B+TypeScript+%2B+Bun;Dark+sky-blue%2C+ROG-flavored%2C+with+eggs+%F0%9F%A5%9A)](https://docs.potenfyr.in)

[![Docs](https://img.shields.io/badge/Hub-docs.potenfyr.in-4fa3ec?style=for-the-badge&logo=githubpages&logoColor=white&labelColor=1c1e26)](https://docs.potenfyr.in)
[![Source](https://img.shields.io/badge/Repo-PotenFYR--Studios%2Fdocs-8b5cf6?style=for-the-badge&logo=github&logoColor=white&labelColor=1c1e26)](https://github.com/PotenFYR-Studios/docs)
[![Stack](https://img.shields.io/badge/Stack-Vite%20%C2%B7%20React%20%C2%B7%20TS%20%C2%B7%20Bun-f97316?style=for-the-badge&logo=vite&logoColor=white&labelColor=1c1e26)](#architecture)
[![Stars](https://img.shields.io/github/stars/PotenFYR-Studios/docs?style=for-the-badge&logo=github&labelColor=1c1e26&color=f97316)](https://github.com/PotenFYR-Studios/docs/stargazers)
[![Discord](https://img.shields.io/badge/Discord-Join%20us-5865F2?style=for-the-badge&logo=discord&logoColor=white&labelColor=1c1e26)](https://discord.gg/zUaN2FPBec)
[![View](https://komarev.com/ghpvc/?username=PotenFYR-Studios-docs&color=ec4899&style=for-the-badge&label=VIEW&labelColor=1c1e26)](https://github.com/PotenFYR-Studios/docs)

<p align="center">
  <b>Project documentation and public showcase</b><br>
  Search the guides at <a href="https://docs.potenfyr.in">docs.potenfyr.in</a>.
  Each project can maintain its own guides, website cards and profile summary.
</p>

</div>

<!-- walkthrough -->
## Visual walkthrough

Search the documentation directory and open the AuthCore server guide with section navigation.

[![Search projects followed by read a guide](docs/assets/walkthrough.gif)](https://docs.potenfyr.in/)

[1. Search projects](docs/assets/preview.png) · [2. Read a guide](docs/assets/detail.png) · [Open documentation](https://docs.potenfyr.in/)
<!-- /walkthrough -->

## Publish from a project

Start with [USAGE.md](USAGE.md) for AI authoring instructions, working examples, block rendering, branch discovery and the complete JSON schemas. The hub reads the `docs/` directory of every public non-fork repository in PotenFYR-Studios: structured pages from `docs/docs.json` plus every Markdown file under `docs/` (including nested folders), discovered automatically. The legacy `content/` mirror has been removed, so each repository's own `docs/` directory is the single source of truth. Publish a complete guide on each documented branch. Include optional website and GitHub cards there to customize that version.

| File | Used by | Format |
| --- | --- | --- |
| `docs/docs.json` | Guide directory, article pages, search and social previews | [Guide schema](public/docs.schema.json) |
| `docs/**/*.md` | Auto-discovered extra pages rendered from Markdown | No extra manifest needed |
| `docs/website.json` | Website description, category, tags and optional featured status | [Website schema](public/website.schema.json) |
| `docs/github.json` | Organization profile table and highlights | [GitHub schema](public/github.schema.json) |
| `docs/assets/preview.png` | First gallery frame, website, profile and default share image | PNG up to 4 MB |
| `docs/assets/detail.png` | Second gallery frame | PNG up to 4 MB |
| `docs/assets/walkthrough.gif` | Each project README | Animated from the two stills |

The three JSON files serve different audiences. Each card can override the shared guide summary and category. A project without a guide can supply either card independently. Projects without cards use their guide metadata or GitHub description. A project without a JSON guide keeps its previous hub pages, if any.

### Guide example

```json
{
  "$schema": "https://docs.potenfyr.in/docs.schema.json",
  "category": "Discord & Web",
  "pages": [
    {
      "slug": "overview",
      "title": "Example SDK",
      "summary": "Read a local sample and inspect its fields.",
      "blocks": [
        { "type": "heading", "text": "Read the sample" },
        { "type": "code", "language": "js", "text": "console.log({ count: 42 })" },
        { "type": "table", "columns": ["Field", "Value"], "rows": [["count", "42"]] }
      ]
    }
  ]
}
```

New projects need exactly one `overview`. Projects with an existing hub overview can supply additional pages alone. Additional pages use unique lowercase slugs such as `getting-started`. A slug ending in `.html` can replace a legacy page at the same path. Other existing pages remain in the sidebar. Supported blocks include headings, paragraphs, ordered steps, notes, code, tables, links and images. Use plain text and HTTPS links or hub paths beginning with `/repo/`. The renderer escapes text and highlights code with Shiki.

Each public project can supply its icon at `docs/assets/logo.png`. The builder discovers that file automatically. To use another PNG, set `logo` in `docs/docs.json` to a path such as `assets/mark.png`. Replace the PNG to update every placement after the next successful docs build and downstream refresh. The catalog adds a content version to the URL so cached icons refresh. Without an icon, the docs show initials and the website and profile keep the text label. A missing explicitly referenced file fails validation.

Optional `logo`, `cover` and image block `src` values reference PNG files such as `assets/dashboard.png`. Keep names lowercase and include alt text for image blocks. Use sample data in screenshots and remove credentials, personal information and private project names before publishing.

### Showcase examples

For `docs/website.json` use a short description and up to five tags.

```json
{
  "$schema": "https://docs.potenfyr.in/website.schema.json",
  "summary": "Inspect sample responses and compare API fields.",
  "category": "Discord & Web",
  "tags": ["TypeScript", "SDK"],
  "featured": false
}
```

For `docs/github.json` keep the summary within 110 characters.

```json
{
  "$schema": "https://docs.potenfyr.in/github.schema.json",
  "summary": "TypeScript SDK with response examples.",
  "category": "Discord & Web"
}
```

### Update a walkthrough

Capture two screens of the same task at 1280 × 800. Save them as `preview.png` and `detail.png`. Run `node scripts/walkthrough.mjs ../PROJECT/docs/assets` from this hub with FFmpeg installed. Check in the GIF and stills together. The README links to the stills so readers can view each step independently. The hub uses arrow controls and respects reduced-motion preferences.

## Build and verify

Run these commands from the hub checkout with Bun and an authenticated GitHub CLI.

```sh
bun install --frozen-lockfile
bun run sync
bun run build:local
bun run typecheck
bun run test
bun scripts/ssr-smoke.tsx
bun run preview
```

- `build:local` previews files in sibling checkouts listed in the public metadata snapshot. It can include unpublished local changes. Use it for review only.
- `build` runs `sync`, refreshes public repository metadata from GitHub, deletes entries for removed or now-private repos, discovers public branches, and reads every repository's `docs/` directory (JSON manifests plus Markdown pages). `build:public` skips the metadata sync and builds from the current `repos.json`. Each documented branch can supply its own cards. Invalid default data stops the build. Additional branches without guides are skipped, and invalid additional guides produce a warning.
- The Pages workflow runs on pushes to main, manual dispatch and a 15-minute schedule (`refresh-stars.yml`). Each run refreshes `repos.json`, rebuilds from live docs, validates `catalog.schema.json`, and commits the changed `repos.json`/`registry.json`/`index.ts` snapshot back to main with `[skip ci]`. GitHub can delay scheduled runs. The website checks visible sessions every five minutes and the profile workflow runs every 15 minutes.
- The generated [catalog](https://docs.potenfyr.in/catalog.json) contains display data and asset paths. The website and profile verify each repository against their own public GitHub lists. Guide pages have static HTML, canonical links, Open Graph metadata, Twitter cards and a [sitemap](https://docs.potenfyr.in/sitemap.xml).

## Implementation

React renders the same structured content for static HTML and browser navigation. Ajv validates every `docs/docs.json`, `website.json`, `github.json` and the generated catalog before publication. Each repository's `docs/` directory supplies all guide content: `docs.json` pages plus auto-discovered Markdown files. The site builds a separate content bundle for each project. Use the search field or press `/` to find matching projects, titles and section headings.

## 📜 License

**PotenFYR Docs** is licensed under the **Apache License 2.0** with the **Commons Clause** condition, kept as two files:

| File | What it holds |
|:---|:---|
| [`LICENSE`](LICENSE) | The Apache License 2.0, full and unmodified text |
| [`COMMONS-CLAUSE`](COMMONS-CLAUSE) | The Commons Clause v1.0 condition that applies on top of it |

- ✅ **Free** to use, study, fork, modify, self-host and redistribute, including commercially and inside larger products or services you build around it.
- ❌ **Not allowed:** selling PotenFYR Docs itself, or a product or service whose value derives entirely or substantially from it (paid hosting of PotenFYR Docs alone included).
- ❌ Using PotenFYR names, logos or trademarks to imply endorsement (Apache-2.0 §6).
- 📚 Each project's documentation mirrored here stays under that project's own license.

The two files are the authoritative legal text; this section is a plain-English summary.

<div align="center">

### 🜲 [docs.potenfyr.in](https://docs.potenfyr.in)-one engine, every repo.

*Vite · React · TypeScript · Bun · Tailwind · shiki · markdown-it*

</div>

---

<!-- markdownlint-disable -->
<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:f97316,50:ec4899,100:8b5cf6&height=120&section=footer&text=Made%20with%20%E2%9D%A4%EF%B8%8F%20by%20PotenFYR%20Studios&fontSize=22&fontColor=ffffff&animation=twinkling" width="100%" alt="footer"/>

</div>
<!-- markdownlint-enable -->

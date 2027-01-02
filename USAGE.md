# Publishing project guides for PotenFYR

Give this guide to the person or AI maintaining a public project. Work in **the project repository**, on the branch whose behavior you are documenting. The docs hub reads the `docs/` directory of every public PotenFYR-Studios repository and renders HTML. Structured guides live in `docs/docs.json`; additional Markdown files under `docs/` (including subfolders) are discovered automatically and rendered as pages. The legacy `content/` mirror in the hub has been removed, so the repository's own `docs/` directory is the single source of truth.

## Instructions for an AI author

1. Inspect the current branch, existing `docs/`, entry points, package scripts, example configuration, tests and `.github/workflows/`. Check each command against the project. Never invent a setting, screenshot, release, measurement or compatibility claim.
2. Identify the user's first successful outcome. Write an overview that explains what the project does, how to start, and what the user should see. Give longer tasks separate pages. Preserve published slugs, working links, translations and unrelated files.
3. Describe one concrete data path in the architecture block. Explain settings in a table. Show a minimal example in the project's actual language. Add verification steps and a troubleshooting detail with a symptom and remedy.
4. Link to the implementation, example configuration and relevant workflow files. Use paths relative to the repository root and verify exact spelling and case. Use a line range only when it improves the explanation. Check the range again after edits.
5. Write separate website and profile summaries. Use sanitized sample data in images. Omit tokens, credentials, real user records, private repository names, local paths and internal hostnames.
6. Validate the JSON and render it locally. Report changed files, checks performed and anything you could not verify. Only publish when authorized.

## Files to create

```text
your-project/
├── README.md
└── docs/
    ├── docs.json
    ├── website.json
    ├── github.json
    ├── guide.md                # optional Markdown page, discovered automatically
    ├── reference/
    │   └── api.md              # optional nested Markdown page
    └── assets/
        ├── logo.svg
        ├── logo.png
        ├── preview.png
        ├── detail.png
        └── walkthrough.gif
```

| File | Where it appears |
| --- | --- |
| `docs.json` | Main JSON guide manifest. Supplies the category, sidebar, page text, headings, references and optional image paths. |
| `docs/**/*.md` | Every Markdown file under `docs/` is parsed into an additional page. The slug comes from the relative path, the title from the first `#` heading and the summary from the first paragraph. |
| `website.json` | Optional branch-specific project card copy, tags, category and featured preference. |
| `github.json` | Optional branch-specific summary and category for the organization profile table. |
| `assets/logo.png` | Shared project icon in docs, website and profile. Link the same file from your repository README. |
| `assets/logo.svg` | Optional editable source for the local branding script. The docs publisher reads PNG files. |
| `assets/preview.png` | First screenshot, default preview card and share image. |
| `assets/detail.png` | Second walkthrough frame. Supply the first frame as well. |
| `assets/walkthrough.gif` | Optional README animation, generated separately from the two stills. |

`docs/docs.json` is needed for structured pages and the repository category; a repository that only has Markdown files under `docs/` is still published with a default category. Explicitly referencing an image makes that file required. A repository needs to be public, owned by PotenFYR-Studios and a non-fork for automatic discovery. The profile and studio project directory exclude `.github` itself. Every Markdown page keeps its headings, lists, code blocks, quotes, tables and links; `docs/assets/*.png` images referenced from Markdown are resolved too.

## Minimal docs.json

This example needs no images. Replace the wording with concrete project instructions.

```json
{
  "$schema": "https://docs.potenfyr.in/docs.schema.json",
  "category": "Discord & Web",
  "pages": [
    {
      "slug": "overview",
      "title": "Project overview",
      "summary": "Find the setup instructions and check the project requirements.",
      "blocks": [
        { "type": "heading", "text": "Before you start" },
        { "type": "source", "text": "Read the project requirements", "path": "README.md" }
      ]
    }
  ]
}
```

Use one of `Minecraft Tooling`, `Hosting Eggs`, `Security & APIs` or `Discord & Web`. Use strict UTF-8 JSON with double quotes, no comments or trailing commas, and no undeclared properties. Do not put Markdown markup or HTML in fields. Text is escaped. Use a block for formatting.

- Keep `docs.json` under one million characters. Add at least one page and one block per page. Use one `overview` page. Older projects with a bundled overview can supplement it on the default branch.
- Page keys are `slug`, `title`, `summary` and `blocks`. Use unique lowercase hyphenated slugs such as `first-run`. Digits and the optional `.html` suffix are accepted. Avoid `index`, `index.html` and `readme`.
- The overview opens at `/repo/<slug>/`. A page named `first-run` opens at `/repo/<slug>/first-run/`. The site uses the repository label as the overview heading. Its summary also supplies the guide directory description. Keep summaries between 1 and 500 characters.
- The reader puts the overview first. Other JSON pages follow in array order. Headings create searchable anchors. Two or more section headings give the desktop reader an outline. On phones use the guide selector beside the branch selector.

## Complete example using FYRDrop

This replaces the minimal example. The image and source paths refer to FYRDrop. Adapt them to the target checkout before building.

```json
{
  "$schema": "https://docs.potenfyr.in/docs.schema.json",
  "category": "Security & APIs",
  "logo": "assets/logo.png",
  "cover": "assets/preview.png",
  "pages": [
    {
      "slug": "overview",
      "title": "FYRDrop",
      "summary": "Share files and notes across authorized devices.",
      "blocks": [
        { "type": "heading", "text": "Architecture" },
        { "type": "architecture", "stages": ["Browser", "FYRDrop server", "Local data directory"] },
        { "type": "source", "text": "Inspect the server entry point", "path": "src/server/index.ts#L1-L7" },
        { "type": "heading", "text": "Configuration" },
        { "type": "paragraph", "text": "Choose a persistent data directory before uploading files." },
        {
          "type": "table",
          "columns": ["Variable", "Purpose"],
          "rows": [
            ["PORT", "Port used by the server"],
            ["DATA_DIR", "Location of stored data"]
          ]
        },
        { "type": "code", "language": "dotenv", "text": "PORT=3000\nDATA_DIR=./data" },
        { "type": "source", "text": "Compare the sample environment", "path": ".env.example" },
        { "type": "note", "text": "Do not publish the populated environment file." },
        { "type": "bullets", "items": ["Keep the data directory on persistent storage.", "Back up the database before upgrading."] },
        { "type": "quote", "text": "Every device pairs once with its own PIN." },
        { "type": "details", "title": "Why is my note missing after a restart?", "text": "Check that the server is still using the same data directory and that its volume is mounted." },
        { "type": "heading", "text": "Automation", "level": 3 },
        { "type": "source", "text": "Inspect the CI checks", "path": ".github/workflows/ci.yml" },
        { "type": "link", "text": "Browse releases", "href": "https://github.com/PotenFYR-Studios/FYRDrop/releases" }
      ]
    },
    {
      "slug": "first-note",
      "title": "Create your first note",
      "summary": "Save a note and verify it from a second device.",
      "blocks": [
        { "type": "steps", "items": ["Sign in and choose New note.", "Write and save a sample note.", "Open the saved note on another authorized device."] },
        { "type": "image", "src": "assets/detail.png", "alt": "FYRDrop note editor with a sample release checklist" }
      ]
    }
  ]
}
```

## Supported blocks

| Type | Fields beyond `type` | Result |
| --- | --- | --- |
| `heading` | `text`, optional `level` | Section heading with a fragment link. Use distinct descriptive titles. `level` is `2`, `3` or `4` (default `2`) and renders nested headings. |
| `paragraph` | `text` | Plain reading text. Split long passages into separate blocks. |
| `note` | `text` | Callout. Phrases such as “Tip” and “Warning” influence the tone automatically. |
| `steps` | `items` | Numbered list of nonempty strings. |
| `bullets` | `items` | Unordered list of nonempty strings. |
| `quote` | `text` | Blockquote rendered with a left rule; line breaks are preserved. |
| `architecture` | `stages` | Ordered diagram with connecting arrows. Use 2–12 short strings of at most 180 characters each. Narrow diagrams and flows with more than four stages stack vertically. For a branching topology use a labeled PNG and explanatory text. |
| `table` | `columns`, `rows` | Header and data rows. Use strings for every cell, including numeric values. Each row must match the header width. Wide tables scroll inside the article. |
| `code` | `language`, `text` | Highlighted preview with line numbers, wrap and copy controls. Valid JSON objects and arrays are indented automatically, including unlabeled examples. Numeric spelling and duplicate keys are preserved. Use lowercase Shiki identifiers such as `bash`, `ts`, `json`, `yaml`, `rust` or `java`. Unknown languages use plain text. Escape line breaks as `\n` and quotes as `\"`. Code never runs. |
| `details` | `title`, `text` | Expandable explanation. Limit the title to 180 characters and the body to 6,000. |
| `source` | `text`, `path` | GitHub file link on the selected branch. Use up to 180 characters for the label and 350 for the path. Allowed path segments use letters, digits, dots, underscores and hyphens. No traversal. Optional suffixes include `#L12` and `#L12-L24`. |
| `link` | `text`, `href` | HTTPS link without embedded credentials or an internal path starting with `/repo/<slug>/`. Internal literal links keep their given destination. |
| `image` | `src`, `alt` | Inline figure with an accessible description and visible caption. |

## Website and GitHub cards

Create `docs/website.json` for the studio directory. The summary is required and may contain up to 280 characters. Supply up to five distinct tags with 1–28 characters each. Use a Boolean for `featured`.

```json
{
  "$schema": "https://docs.potenfyr.in/website.schema.json",
  "category": "Security & APIs",
  "summary": "Share files and notes on your own server.",
  "tags": ["self-hosted", "file sharing"],
  "featured": false
}
```

Create `docs/github.json` for a shorter profile description. Its summary is required and limited to 110 characters. The table can further truncate long descriptions. Only the summary, category and schema URL are supported.

```json
{
  "$schema": "https://docs.potenfyr.in/github.schema.json",
  "category": "Security & APIs",
  "summary": "Self-hosted file and note sharing for trusted devices."
}
```

If a card file is omitted, consumers use available guide or repository metadata. Do not manually edit generated profile sections or `dist/catalog.json`.

## Assets and identity

Use lowercase paths matching `assets/[a-z0-9_-]+.png` inside JSON. Place the corresponding files in `docs/assets/`. Use real PNG files of at most 4,000,000 bytes each and dimensions no larger than 8192 × 8192. Prefer a square 512 × 512 logo and 1280 × 800 screenshots. The reader shows a walkthrough button when the preview is present.

Replace `logo.png` to update the shared icon. The build versions its URL by image content. A custom `logo` or `cover` overrides the default path in docs. Keep the standard names for compatibility with downstream cards. If there is no logo, the reader falls back to initials.

For projects using the supplied SVG, edit `docs/assets/logo.svg` first. From the hub checkout, run `node scripts/brand.mjs fyrdrop` with the correct lowercased catalog slug. This overwrites generated icons in the sibling checkout. Inspect the target map and the diff first. Native icon generation uses the Tauri CLI in the LinkFYR desktop checkout. The script handles mapped application paths only. New applications need their favicon and platform icon targets connected explicitly.

For a README animation run `node scripts/walkthrough.mjs ../FYRDrop/docs/assets` from the hub with FFmpeg available. Keep still-image links for readers who disable animation. The following markup belongs in the project README only.

```html
<img src="docs/assets/logo.png" width="88" height="88" alt="FYRDrop logo">
<a href="https://docs.potenfyr.in/repo/fyrdrop/"><img src="docs/assets/walkthrough.gif" alt="Create and verify a note"></a>
```

## Branches and releases

- Commit a self-contained `docs/docs.json`, an overview and all referenced assets on each public branch intended for publication. The publisher discovers public branches automatically. Do not put a publishable manifest on a draft branch if the guide should stay unpublished.
- Additional branches are read from their commit snapshots. Missing manifests are skipped. Check build logs for invalid additional branches. An invalid default manifest or required asset can stop the build.
- The reader and studio directory use the branch names from the generated catalog. A branch switch keeps the current page when available and otherwise opens its overview. Copy the generated URL with **Copy link**. The route uses a stable suffix so branch names containing slashes work. Do not guess it.
- The default branch supplies the initial project card. Each other branch with valid `docs.json` can supply its own `website.json`, `github.json`, logo and preview. The studio selector updates the project card. The GitHub profile adds links with branch summaries under the project. Without a channel summary, the overview supplies the description. **Source** follows the chosen branch. **Releases** opens the repository's release list. For a specific published version use a verified HTTPS link to its release tag. A tag alone does not create a documentation branch.
- The website and profile refresh from the published catalog. A local edit becomes visible publicly only after the project changes are published, the docs deployment succeeds and consumers refresh.

## Verify from the hub checkout

Keep the project and hub checkouts as siblings. Run these commands inside the **docs hub** repository with Bun installed. Fetch remote branches in the project checkout first if you need to test a newly published branch. The local builder uses the working tree for the main guide and `origin/*` for additional versions.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build:local
bun scripts/ssr-smoke.tsx
bun run preview --host 127.0.0.1 --port 4173
```

For a newly public repository missing from the local metadata, run `bun run sync` with GitHub CLI access before building. `bun run build` runs `sync` and reads published GitHub data; `bun run build:public` skips the metadata sync and builds from the current `repos.json` plus live public `docs/` directories. Use `build:local` for unpublished edits. The scheduled workflow refreshes `repos.json`, removes deleted or now-private repositories from the build and commits the refreshed snapshot back to the hub.

Check the directory, the direct guide URL, the page selector, source links, branch switch, table scrolling, code copy, walkthrough and narrow phone view. Compare `dist/catalog.json` with the expected slug, versions, logo, cover and page count. If a page is missing, check the branch, file case, schema and build output first.

The authoritative formats are [docs.schema.json](public/docs.schema.json), [website.schema.json](public/website.schema.json), [github.schema.json](public/github.schema.json) and [catalog.schema.json](public/catalog.schema.json). The [project parser](scripts/project-docs.ts) adds checks for duplicate slugs, table width, asset validity and safe links, and the build validates the generated catalog against the catalog schema.

## Schema reference for automated authors

The following are the complete Draft 7 schemas used by the hub. The four JSON blocks labeled with local filenames below are **validators**. Do not copy them into the project's content files. Use the examples above as instances and validate each instance against its matching schema. In a checkout, prefer the files under `public/` as the source of truth.

### Field and path rules

| Object | Required keys | Optional keys | Notes |
| --- | --- | --- | --- |
| Guide manifest | `category`, `pages` | `$schema`, `logo`, `cover` | A string schema URL is an editor hint. The build chooses its validator from the filename. |
| Page | `slug`, `title`, `summary`, `blocks` | None | Every page must have a title, a summary and at least one block. |
| Block | `type` and every required field listed in the block table | Optional `heading.level` | Choose exactly one of the thirteen shapes. Extra fields fail validation. |
| Website card | `summary` | `$schema`, `category`, `tags`, `featured` | A missing featured flag leaves the website free to apply its own selection. |
| GitHub card | `summary` | `$schema`, `category` | A plain-text summary without badges or embedded links works best. |
| Catalog (generated) | `slug`, `versions`, `repo`, `files`, `pages` | `website`, `github`, `logo`, `cover`, `category`, `summary` | Output file written to `dist/catalog.json`; never hand-edit it. |

The project label, slug, public URL, default branch, stars, language and topics come from public repository metadata. The hub normalizes the repository name to lowercase, removes one leading dot and removes a trailing `-studios`. Do not add `repo`, `branch`, `versions`, `releases`, `stars`, `gallery` or `pagesCount` to the input files. Branch lists, GitHub links, gallery entries, asset URLs, page counts and search metadata are derived. An arbitrary asset placed under `docs/assets/` is not automatically a gallery frame.

### Checks beyond JSON Schema

- Supply a single JSON object per file. The parser checks duplicate and reserved page slugs, overview availability, table row widths, link credentials and source path traversal. It does not fetch every linked file to check that it exists. Verify links yourself on the selected branch.
- Every `docs/**/*.md` or `.markdown` file is discovered automatically in addition to the pages in `docs.json`. Its slug comes from the relative path (slashes become hyphens, `README.md` becomes `project-reference`, `index.md` becomes `documentation-index`), its title comes from the first `#` heading, and its summary comes from the first paragraph. Colliding slugs get a numeric suffix. Markdown is converted to the same block schema: headings, paragraphs, lists, quotes, tables, fenced code and local `assets/*.png` images. HTML blocks from badges are ignored.
- `docs.json` is optional for a Markdown-only repository; it receives the default `Security & APIs` category and no `logo`/`cover` unless one is set. All public repos in this organization should still provide `docs/docs.json` for category, sidebar ordering and detailed guide pages.
- Source links refer to files in the same repository. For a directory, external reference, issue, comparison or release, use an HTTPS `link` block. Do not paste shell commands into a URL. Line fragments use GitHub's one-based line numbers.
- The asset loader checks the PNG signature, size and header dimensions. Open every image to verify that it decodes and is readable. File paths are relative to `docs/` and case sensitive on the publishing host.
- Named headings are converted to lowercase dash-separated anchors. Repeated headings get a numeric suffix. Use descriptive text instead of depending on a generated suffix. `heading.level` can be `2`, `3` or `4`; levels deeper than 4 are clamped in Markdown imports.
- If a field is unavailable, omit the optional property. Empty arrays for pages or blocks, `null` values, numeric table cells and string booleans such as `"false"` are invalid.
- HTML, scripts, arbitrary embeds, Mermaid source, executable widgets and nested block arrays are not supported content types. Use `code` for literal snippets, `architecture` for a linear flow or `image` for a complex diagram.
- The scheduled **Refresh public project docs and catalog** workflow runs at minutes 07, 22, 37 and 52 of each hour (manual dispatch and `repository_dispatch` types `refresh-docs`, `repo-update` and `release` also work). It runs `bun run sync` to replace `src/data/repos.json` with the current public non-fork repositories — adding new repos and deleting entries for removed/private ones — then builds from every repository's `docs/` directory, validates the config JSON schemas and `.vite/catalog.json`, and commits the changed `repos.json`/`registry.json`/`index.ts` snapshot with `[skip ci]`. Build automatically deletes content chunks and registry pages for guides that disappeared. Scheduling, build time and downstream caches can delay updates. The website reads the deployed catalog at runtime. The organization profile checks it at minutes 12, 27, 42 and 57. For immediate verification run **Refresh public project docs and catalog** in the docs repository, wait for deployment, then run **Update Org Profile README** in `.github`. Check `https://docs.potenfyr.in/catalog.json` for the project and its `versions`. Deleting a branch, repository or manifest removes that version/project on the next successful refresh. Only supported manifests, Markdown pages and referenced assets are published.

### Example validation failures

| Input mistake | Correction |
| --- | --- |
| `"slug": "Getting Started"` | Use `"slug": "getting-started"` and keep the human-readable wording in `title`. |
| `"logo": "docs/assets/My Logo.svg"` | Export the PNG to `docs/assets/logo.png` and write `"logo": "assets/logo.png"`. |
| `"rows": [["port", 3000]]` | Use `"rows": [["port", "3000"]]` with two headers. |
| `"path": "../config.yml"` | Use the exact repository-relative path, for example `"path": "src/main/resources/config.yml"`. |
| `"type": "warning"` | Use `"type": "note"` with text beginning with “Warning”. |
| `"type": "code", "lang": "TS"` | Use `"type": "code", "language": "ts"` and supply `text`. |
| `"type": "heading", "level": 6` | Use `level` `2`, `3` or `4`; headings default to `2`. |
| `"type": "bullets", "items": []` | Supply at least one nonempty item. |
| `"type": "quote", "text": ""` | Supply nonempty quote text. |

### Complete schemas

The checks in `scripts/project-docs.test.ts` compare these copies with the source files and validate the example documents. If a schema changes, update its copy here and the affected examples in the same change.

<details>
<summary><code>public/docs.schema.json</code></summary>

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "category",
    "pages"
  ],
  "properties": {
    "$schema": {
      "type": "string",
      "minLength": 1
    },
    "category": {
      "enum": [
        "Minecraft Tooling",
        "Hosting Eggs",
        "Security & APIs",
        "Discord & Web"
      ]
    },
    "pages": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "slug",
          "title",
          "summary",
          "blocks"
        ],
        "properties": {
          "slug": {
            "type": "string",
            "pattern": "^[a-z0-9]+(-[a-z0-9]+)*(\\.html)?$"
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "summary": {
            "type": "string",
            "minLength": 1,
            "maxLength": 500
          },
          "blocks": {
            "type": "array",
            "minItems": 1,
            "items": {
              "oneOf": [
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "heading"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    },
                    "level": {
                      "type": "integer",
                      "enum": [
                        2,
                        3,
                        4
                      ]
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "paragraph"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "note"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "quote"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "items"
                  ],
                  "properties": {
                    "type": {
                      "const": "steps"
                    },
                    "items": {
                      "type": "array",
                      "minItems": 1,
                      "items": {
                        "type": "string",
                        "minLength": 1
                      }
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "items"
                  ],
                  "properties": {
                    "type": {
                      "const": "bullets"
                    },
                    "items": {
                      "type": "array",
                      "minItems": 1,
                      "items": {
                        "type": "string",
                        "minLength": 1
                      }
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "language",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "code"
                    },
                    "language": {
                      "type": "string",
                      "pattern": "^[a-z0-9_+-]+$"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "columns",
                    "rows"
                  ],
                  "properties": {
                    "type": {
                      "const": "table"
                    },
                    "columns": {
                      "type": "array",
                      "minItems": 1,
                      "items": {
                        "type": "string",
                        "minLength": 1
                      }
                    },
                    "rows": {
                      "type": "array",
                      "minItems": 1,
                      "items": {
                        "type": "array",
                        "minItems": 1,
                        "items": {
                          "type": "string"
                        }
                      }
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text",
                    "href"
                  ],
                  "properties": {
                    "type": {
                      "const": "link"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1
                    },
                    "href": {
                      "type": "string",
                      "pattern": "^(https://|/repo/[a-z0-9_-]+/)"
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "src",
                    "alt"
                  ],
                  "properties": {
                    "type": {
                      "const": "image"
                    },
                    "src": {
                      "type": "string",
                      "pattern": "^assets/[a-z0-9_-]+\\.png$"
                    },
                    "alt": {
                      "type": "string",
                      "minLength": 1
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "stages"
                  ],
                  "properties": {
                    "type": {
                      "const": "architecture"
                    },
                    "stages": {
                      "type": "array",
                      "minItems": 2,
                      "maxItems": 12,
                      "items": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 180
                      }
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "title",
                    "text"
                  ],
                  "properties": {
                    "type": {
                      "const": "details"
                    },
                    "title": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 180
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 6000
                    }
                  }
                },
                {
                  "type": "object",
                  "additionalProperties": false,
                  "required": [
                    "type",
                    "text",
                    "path"
                  ],
                  "properties": {
                    "type": {
                      "const": "source"
                    },
                    "text": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 180
                    },
                    "path": {
                      "type": "string",
                      "maxLength": 350,
                      "pattern": "^[a-zA-Z0-9_.-]+(/[a-zA-Z0-9_.-]+)*(#L[1-9][0-9]*(-L[1-9][0-9]*)?)?$"
                    }
                  }
                }
              ]
            }
          }
        }
      }
    },
    "logo": {
      "type": "string",
      "pattern": "^assets/[a-z0-9_-]+\\.png$"
    },
    "cover": {
      "type": "string",
      "pattern": "^assets/[a-z0-9_-]+\\.png$"
    }
  }
}
```

</details>

<details>
<summary><code>public/website.schema.json</code></summary>

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "summary"
  ],
  "properties": {
    "$schema": {
      "type": "string"
    },
    "summary": {
      "type": "string",
      "pattern": "\\S",
      "maxLength": 280
    },
    "category": {
      "enum": [
        "Minecraft Tooling",
        "Hosting Eggs",
        "Security & APIs",
        "Discord & Web"
      ]
    },
    "tags": {
      "type": "array",
      "maxItems": 5,
      "uniqueItems": true,
      "items": {
        "type": "string",
        "minLength": 1,
        "maxLength": 28
      }
    },
    "featured": {
      "type": "boolean"
    }
  }
}
```

</details>

<details>
<summary><code>public/github.schema.json</code></summary>

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "summary"
  ],
  "properties": {
    "$schema": {
      "type": "string"
    },
    "summary": {
      "type": "string",
      "pattern": "\\S",
      "maxLength": 110
    },
    "category": {
      "enum": [
        "Minecraft Tooling",
        "Hosting Eggs",
        "Security & APIs",
        "Discord & Web"
      ]
    }
  }
}
```

</details>

<details>
<summary><code>public/catalog.schema.json</code></summary>

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "array",
  "items": {
    "type": "object",
    "additionalProperties": false,
    "required": [
      "slug",
      "versions",
      "repo",
      "files",
      "pages"
    ],
    "properties": {
      "slug": {
        "type": "string",
        "pattern": "^[a-z0-9_-]+$"
      },
      "versions": {
        "type": "array",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "name",
            "slug"
          ],
          "properties": {
            "name": {
              "type": "string",
              "minLength": 1
            },
            "slug": {
              "type": "string",
              "minLength": 1
            },
            "website": {
              "type": "object"
            },
            "github": {
              "type": "object"
            },
            "logo": {
              "type": "string"
            },
            "cover": {
              "type": "string"
            },
            "summary": {
              "type": "string"
            },
            "category": {
              "type": "string"
            }
          }
        }
      },
      "repo": {
        "type": "string",
        "pattern": "^https://github\\.com/PotenFYR-Studios/[^/]+$"
      },
      "website": {
        "type": "object"
      },
      "github": {
        "type": "object"
      },
      "files": {
        "type": "array",
        "items": {
          "type": "string",
          "minLength": 1
        }
      },
      "logo": {
        "type": "string"
      },
      "cover": {
        "type": "string"
      },
      "category": {
        "type": "string"
      },
      "summary": {
        "type": "string"
      },
      "pages": {
        "type": "integer",
        "minimum": 0
      }
    }
  }
}
```

</details>

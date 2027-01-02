import { language } from "./code";
import { projectDocs, projectPage, branchSlug, branches } from "./project-docs";
/*
 * build-content.ts — reads docs/ from every public repository (docs.json plus
 * any Markdown files under docs/), validates them against public/docs.schema.json
 * and writes one highlighted JSON chunk per repository for the SPA.
 *
 * Inputs:  sibling project checkouts (--local) or GitHub (--public), src/data/repos.json
 * Outputs: src/data/content/<slug>.json, src/data/registry.json, .vite/catalog.json
 */
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, basename as path } from "node:path";
import { createHighlighter, bundledLanguages } from "shiki";
import Ajv from "ajv";
import catalogSchema from "../public/catalog.schema.json";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
const META_FILE = join(ROOT, "src/data/repos.json");

/* ------------ presentation metadata (fallback when a repository has no guide) ------------ */
const OVERRIDES: Record<string, { category: string; blurb: string; showInNav?: boolean }> = {
  authcore: { category: "Minecraft Tooling", blurb: "Server authentication for Fabric, Forge and NeoForge" },
  statfyr: { category: "Minecraft Tooling", blurb: "Real-time player-stats REST API" },
  ojaj: { category: "Minecraft Tooling", blurb: "OneJumpAllJump - synchronized chaos plugin" },
  echoingdeaths: { category: "Minecraft Tooling", blurb: "Immersive death-curse mechanics" },
  customdamagenumbers: { category: "Minecraft Tooling", blurb: "Animated packet-only damage indicators" },
  "minecraft-eggs": { category: "Hosting Eggs", blurb: "One universal Minecraft egg, 18+ server types" },
  "prog-language-eggs": { category: "Hosting Eggs", blurb: "Run 50+ languages in one container" },
  "database-eggs": { category: "Hosting Eggs", blurb: "One egg, every database under the sun" },
  "shell-eggs": { category: "Hosting Eggs", blurb: "Host any shell, from one panel egg" },
  "potenfyr-nest": { category: "Hosting Eggs", blurb: "Central mirror of every egg collection" },
  "pteroops-mcp": { category: "Security & APIs", blurb: "AI-powered Pterodactyl ops through MCP" },
  vigilfyr: { category: "Security & APIs", blurb: "Guard-rails for AI coding agents" },
  fyrwall: { category: "Security & APIs", blurb: "Clean GUI over UFW & iptables, zero root" },
  linkfyr: { category: "Security & APIs", blurb: "Per-app network control layer" },
  "hbs-tool": { category: "Security & APIs", blurb: "Offline-first config-security review" },
  fyrdrop: { category: "Security & APIs", blurb: "Self-hosted, encrypted sharing hub for your own devices" },
  "discord-botlists": { category: "Discord & Web", blurb: "Post bot stats and receive vote webhooks" },
  web: { category: "Discord & Web", blurb: "Official PotenFYR Studios website" },
};

const CATEGORIES = ["Minecraft Tooling", "Hosting Eggs", "Security & APIs", "Discord & Web"] as const;
const CATEGORY_PITCH: Record<string, string> = {
  "Minecraft Tooling": "Mods, plugins & frameworks for Paper, Spigot, Fabric, Forge and NeoForge servers.",
  "Hosting Eggs": "Pterodactyl / Pelican / Feather container eggs that ship in one image.",
  "Security & APIs": "Auth, firewall, agent-guard and config-audit tooling for production.",
  "Discord & Web": "SDKs, bots and web platforms that power the community.",
};

type Heading = { id: string; level: number; text: string };
type Page = { path: string; overview: boolean; title: string; headings: Heading[]; excerpt: string; html: string; blocks: unknown[] };

async function main() {
  const meta: Record<string, any> = JSON.parse(readFileSync(META_FILE, "utf8"));
  const mode = process.argv[2] ?? "";
  const projects = new Map<string, Awaited<ReturnType<typeof projectDocs>>>();
  const names = Object.keys(meta);
  for (let i = 0; i < names.length; i += 6) {
    await Promise.all(names.slice(i, i + 6).map(async slug => {
      const refs = branches(meta[slug], mode);
      const head = refs.find(b => b.name === meta[slug].defaultBranch);
      if (mode === "--public" && refs.length && !head) throw Error("Missing default branch for " + slug);
      const project = await projectDocs(meta[slug], mode, false, mode === "--public" ? head?.sha : undefined);
      projects.set(slug, project);
      for (const branch of refs) {
        if (branch === head) continue;
        const key = branchSlug(slug, branch.name);
        if (Object.hasOwn(meta, key)) throw Error("Conflicting branch slug " + key);
        const version = { ...meta[slug], name: key, parent: slug, sha: branch.sha, defaultBranch: branch.name };
        const extra = await projectDocs(version, mode, false, branch.sha).catch(error => {
          console.warn("Skipping unreadable documentation branch", slug, JSON.stringify(branch.name), String(error));
          return undefined;
        });
        if (!extra?.project) continue;
        projects.set(key, extra);
        meta[key] = version;
      }
    }));
  }
  // A project can start publishing guides on a release branch before its default branch.
  for (const slug of names) {
    if (projects.get(slug)?.project) continue;
    const first = Object.keys(meta).find(key => meta[key].parent === slug);
    if (first) {
      const branch = meta[first];
      const original = projects.get(slug)!;
      const promoted = await projectDocs({ ...branch, name: slug }, mode, false, branch.sha);
      if (!promoted.project) throw Error("Missing promoted branch manifest");
      projects.set(slug, { ...promoted, website: promoted.website ?? original.website, github: promoted.github ?? original.github });
      meta[slug] = { ...branch, name: slug, parent: undefined };
      projects.delete(first);
      delete meta[first];
    }
  }
  const slugs = Object.keys(meta).filter(slug => projects.get(slug)?.project).sort();
  if (!slugs.length) throw new Error("No public project documentation found");
  const fenceLangs = new Set<string>(["json"]);
  for (const { project } of projects.values()) {
    if (!project) continue;
    for (const page of project.pages) {
      for (const block of page.blocks) if (block.type === "code") fenceLangs.add(language(block.language));
    }
  }
  const loadable = [...fenceLangs].filter(l => Object.hasOwn(bundledLanguages, l));
  const highlighter = await createHighlighter({
    themes: ["github-dark"],
    langs: loadable.length ? (loadable as never) : (["text"] as never),
  });

  const registry: any = { categories: CATEGORIES, categoryPitch: CATEGORY_PITCH, repos: [], branches: [] };
  let totalPages = 0;

  mkdirSync(join(ROOT, "src/data/content"), { recursive: true });
  for (const file of readdirSync(join(ROOT, "src/data/content"))) {
    if (file.endsWith(".json") && !slugs.includes(path(file, ".json"))) {
      rmSync(join(ROOT, "src/data/content", file));
    }
  }
  rmSync(join(ROOT, "src/data/index.ts"), { force: true });

  for (const slug of slugs) {
    const m = meta[slug];
    const { project, logo, cover, gallery } = projects.get(slug)!;
    if (!project) continue;
    const pages: Page[] = project.pages.map(page => projectPage(slug, page, highlighter, m, projects.get(slug)?.urls));
    totalPages += pages.length;
    pages.sort((a, b) => Number(b.overview) - Number(a.overview));
    const overviewIdx = pages.find(p => p.overview)?.path ?? null;
    const entry = {
      slug, logo, cover, gallery, branch: m.defaultBranch, parent: m.parent,
      label: m.label ?? slug,
      description: m.description ?? "",
      repo: m.repo ?? `https://github.com/PotenFYR-Studios/${slug}`,
      stars: m.stars ?? 0,
      language: m.language ?? "",
      topics: m.topics ?? [],
      pushedAt: m.pushedAt ?? null,
      category: project.category ?? OVERRIDES[slug]?.category ?? "Security & APIs",
      blurb: project.pages.find(p => p.slug === "overview")?.summary ?? OVERRIDES[slug]?.blurb ?? m.description ?? "",
      default: overviewIdx ?? pages[0]?.path ?? null,
      pageList: pages.map(p => ({ path: p.path, overview: p.overview, title: p.title, headings: p.headings })),
    };
    writeFileSync(join(ROOT, "src/data/content", `${slug}.json`), JSON.stringify({ slug, pages }, null, 0));
    (m.parent ? registry.branches : registry.repos).push(entry);
  }
  mkdirSync(join(ROOT, ".vite"), { recursive: true });
  const catalog = names.map(slug => {
    const entry = projects.get(slug)!;
    const { website, github, files, logo, cover } = entry;
    const doc = registry.repos.find((r: { slug: string }) => r.slug === slug);
    const versions = [...registry.repos, ...registry.branches].filter(r => (r.parent ?? r.slug) === slug).map(r => {
      if (!r.parent) return { name: r.branch, slug: r.slug };
      const version = projects.get(r.slug)!;
      return { name: r.branch, slug: r.slug, website: version.website, github: version.github, logo: version.logo, cover: version.cover, summary: r.blurb, category: r.category };
    });
    return { slug, versions, repo: meta[slug].repo, website, github, files, logo, cover,
      category: doc?.category, summary: doc?.blurb, pages: doc?.pageList.length ?? 0 };
  });
  const checkCatalog = new Ajv().compile(catalogSchema);
  if (!checkCatalog(catalog)) throw Error("Invalid catalog: " + new Ajv().errorsText(checkCatalog.errors));
  writeFileSync(join(ROOT, ".vite/branches.json"), JSON.stringify(registry.branches.map((r: any) => ({ slug: r.slug, files: projects.get(r.slug)!.files }))));
  writeFileSync(join(ROOT, ".vite/catalog.json"), JSON.stringify(catalog));
  registry.stats = { repos: registry.repos.length, pages: totalPages };

  let generatedAt = new Date().toISOString();
  try {
    const previous = JSON.parse(readFileSync(join(ROOT, "src/data/registry.json"), "utf8"));
    const { generatedAt: previousGeneratedAt, ...previousBody } = previous;
    if (typeof previousGeneratedAt === "string" && JSON.stringify(previousBody) === JSON.stringify(registry)) {
      generatedAt = previousGeneratedAt;
    }
  } catch { /* first build */ }
  const registryOutput = { generatedAt, ...registry };
  writeFileSync(join(ROOT, "src/data/index.ts"), typedRegistryTs());
  writeFileSync(join(ROOT, "src/data/registry.json"), JSON.stringify(registryOutput, null, 2) + "\n");
  console.log(`✓ ${registry.repos.length} repos · ${totalPages} pages · registry.json + ${slugs.length} chunks`);

  function typedRegistryTs() {
    return `import registryJson from "./registry.json";
import reposJson from "./repos.json";
export const registry = registryJson as unknown as Registry;
export const reposMeta = reposJson as unknown as Record<string, RepoMeta>;
export type RepoMeta = {
  name: string; label: string; repo: string; description: string; stars: number;
  language: string; topics: string[]; pushedAt: string | null; defaultBranch: string;
};
export type Heading = { id: string; level: number; text: string };
export type PageEntry = { path: string; overview: boolean; title: string };
export type PageMeta = { path: string; overview: boolean; title: string; headings: Heading[] };
export type RepoEntry = {
  slug: string; label: string; description: string; repo: string; stars: number;
  language: string; topics: string[]; pushedAt: string | null;
  category: string; blurb: string; default: string | null; pageList: PageMeta[];
};
export type Registry = {
  generatedAt: string;
  categories: string[];
  categoryPitch: Record<string, string>;
  repos: RepoEntry[];
  stats: { repos: number; pages: number };
};
export async function loadRepoContent(slug: string): Promise<{ slug: string; pages: (PageEntry & { html: string; excerpt: string })[] }> {
  return (await import(\`./content/\${slug}.json\`)) as never;
}
`;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

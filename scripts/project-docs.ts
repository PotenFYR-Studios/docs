import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import Ajv from "ajv";
import { escapeHTML } from "bun";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bundledLanguages, type Highlighter } from "shiki";
import type { Block, RepoMeta } from "../src/data/types";
import website from "../public/website.schema.json";
import github from "../public/github.schema.json";
import schema from "../public/docs.schema.json";

type Section =
  | { type: "architecture"; stages: string[] }
  | { type: "details"; title: string; text: string }
  | { type: "source"; path: string; text: string }
  | { type: "image"; src: string; alt: string }
  | { type: "heading" | "paragraph" | "note"; text: string }
  | { type: "code"; language: string; text: string }
  | { type: "link"; href: string; text: string }
  | { type: "steps"; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] };
type Project = { logo?: string; cover?: string; category: string; pages: { slug: string; title: string; summary: string; blocks: Section[] }[] };
const ajv = new Ajv();
const valid = ajv.compile<Project>(schema);

export function parseProject(raw: string, hasOverview = false): Project {
  if (raw.length > 1_000_000) throw Error("docs/docs.json exceeds one million characters");
  const project: unknown = JSON.parse(raw);
  if (!valid(project)) throw Error(ajv.errorsText(valid.errors));
  const names = new Set<string>();
  for (const page of project.pages) {
    if (names.has(page.slug) || ["index", "index.html", "readme"].includes(page.slug)) throw Error("Duplicate or reserved slug: " + page.slug);
    names.add(page.slug);
    for (const block of page.blocks) {
      if (block.type === "source" && block.path.split("#")[0]!.split("/").some(part => /^\.+$/.test(part))) throw Error("Invalid source path");
      if (block.type === "table" && block.rows.some(row => row.length !== block.columns.length)) throw Error("Table row width mismatch");
      if (block.type === "link") {
        const url = new URL(block.href, "https://docs.potenfyr.in");
        if (url.protocol !== "https:" || url.username || url.password) throw Error("Invalid link");
      }
    }
  }
  if (!hasOverview && !names.has("overview")) throw Error("An overview page is required");
  return project;
}

type Card = { summary: string; category?: string; featured?: boolean; tags?: string[] };
const validators = { website: ajv.compile<Card>(website), github: ajv.compile<Card>(github) };

export function branchSlug(slug: string, ref: string) {
  return slug + "--ref-" + createHash("sha256").update(ref).digest("hex").slice(0,12);
}

export function branches(repo: RepoMeta, mode: string): { name: string; sha: string }[] {
  const name = repo.repo.split("/").pop()!;
  let list: {name:string;sha:string}[] = [];
  if (mode === "--public") {
    const raw = execFileSync("gh", ["api", "repos/PotenFYR-Studios/" + name + "/branches?per_page=100", "--paginate", "--slurp"], {encoding:"utf8"});
    list = JSON.parse(raw).flat().map((b: any) => ({ name:b.name, sha:b.commit.sha }));
  } else if (mode === "--local") {
    const cwd = join(import.meta.dir,"../..",name);
    if (!existsSync(join(cwd,".git"))) return [];
    const refs = execFileSync("git", ["for-each-ref","--format=%(objectname) %(refname:strip=3)","refs/remotes/origin"],{cwd,encoding:"utf8"});
    list = refs.trim().split(/\r?\n/).filter(Boolean).map(line => ({sha:line.split(" ")[0]!,name:line.split(" ")[1]!}));
  }
  return list.filter(b => b.name !== repo.defaultBranch && b.name !== "HEAD" && /^[a-f0-9]{40}$/.test(b.sha));
}

export async function projectDocs(repo: RepoMeta, mode: string, hasOverview: boolean, sha?: string) {
  const name = repo.repo.split("/").pop()!;
  if (!/^[\w.-]+$/.test(name) || name === "." || name === ".." || repo.repo !== "https://github.com/PotenFYR-Studios/" + name) throw Error("Invalid repository");
  async function read(file: string) {
    if (mode === "--local") {
      if (sha) {
        const cwd = join(import.meta.dir,"../..",name);
        const result = spawnSync("git",["cat-file","blob",sha+":docs/"+file],{cwd,maxBuffer:4_000_000});
        if (result.error) throw result.error;
        return result.status === 0 ? result.stdout : undefined;
      }
      const path = join(import.meta.dir, "../..", name, "docs", file);
      if (existsSync(path)) return readFileSync(path);
    } else if (mode === "--public") {
      const response = await fetch(`https://raw.githubusercontent.com/PotenFYR-Studios/${name}/${sha ?? "refs/heads/" + repo.defaultBranch}/docs/${file}`, {
        redirect: "error", credentials: "omit", signal: AbortSignal.timeout(20000),
      });
      if (response.status === 404) return;
      if (!response.ok) throw Error(name + "/" + file + " HTTP " + response.status);
      if (Number(response.headers.get("content-length")) > 4_000_000) throw Error("Asset too large");
      return Buffer.from(await response.arrayBuffer());
    }
  }
  async function card(target: keyof typeof validators) {
    const raw = await read(target + ".json");
    if (!raw) return;
    const data: unknown = JSON.parse(raw.toString());
    const check = validators[target];
    if (!check(data)) throw Error(target + ".json " + ajv.errorsText(check.errors));
    return data;
  }
  try {
    const [raw, website, github] = sha ? [await read("docs.json"), undefined, undefined] as const : await Promise.all([read("docs.json"), card("website"), card("github")]);
    if (sha && !raw) return { files: [], project: undefined, gallery: [], website, github, logo: undefined, cover: undefined };
    const project = raw ? parseProject(raw.toString(), hasOverview) : undefined;
    const assets = new Set<string>();
    if (project?.logo) assets.add(project.logo);
    if (project?.cover) assets.add(project.cover);
    for (const page of project?.pages ?? []) {
      for (const block of page.blocks) if (block.type === "image") assets.add(block.src);
    }
    const required = new Set(assets);
    const icon = project?.logo ?? "assets/logo.png";
    assets.add(icon);
    let logo: string | undefined;
    assets.add("assets/preview.png");
    assets.add("assets/detail.png");
    const files: string[] = [];
    for (const file of assets) {
      if (file === "assets/detail.png" && !required.has(file) && !files.includes("assets/preview.png")) continue;
      const bytes = await read(file);
      if (!bytes && !required.has(file)) continue;
      if (!bytes || bytes.length < 24 || bytes.readUInt32BE(16) > 8192 || bytes.readUInt32BE(20) > 8192 || bytes.length > 4_000_000 || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw Error("Missing or invalid PNG " + file);
      const dir = join(import.meta.dir, "../.vite/showcase", repo.name);
      mkdirSync(join(dir, "assets"), { recursive: true });
      writeFileSync(join(dir, file), bytes);
      files.push(file);
      if (file === icon) {
        const version = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
        logo = `/showcase/${repo.name}/${file}?v=${version}`;
      }
    }
    const base = "/showcase/" + repo.name + "/";
    const gallery = ["assets/preview.png", "assets/detail.png"].filter(file => files.includes(file)).map(file => base + file);
    const cover = project?.cover;
    return { project, website, github, files, gallery, logo, cover: cover ? base + cover : gallery[0] };
  } catch (error) {
    throw Error(name + "/docs: " + String(error));
  }
}

export function projectPage(slug: string, page: Project["pages"][number], highlighter: Highlighter, repo?: RepoMeta) {
  const headings: { id: string; level: number; text: string }[] = [];
  const blocks: Block[] = [{ t: 2, html: escapeHTML(page.summary) }];
  for (const b of page.blocks) {
    switch (b.type) {
      case "architecture": blocks.push({ t: 10, stages: b.stages }); break;
      case "details": blocks.push({ t: 11, title: b.title, text: b.text }); break;
      case "source": {
        if (!repo) throw Error("A repository is required for a source link");
        const href = repo.repo + "/blob/" + repo.defaultBranch.split("/").map(encodeURIComponent).join("/") + "/" + b.path;
        blocks.push({ t: 12, href, path: b.path, text: b.text });
        break;
      }
      case "heading": {
        const base = b.text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
        let id = base;
        for (let n = 2; headings.some(h => h.id === id); n++) id = base + "-" + n;
        const heading = { id, level: 2, text: b.text };
        headings.push(heading);
        blocks.push({ t: 1, ...heading });
        break;
      }
      case "image": blocks.push({ t: 7, src: `/showcase/${slug}/${b.src}`, alt: b.alt }); break;
      case "paragraph": blocks.push({ t: 2, html: escapeHTML(b.text) }); break;
      case "note": blocks.push({ t: 6, html: escapeHTML(b.text) }); break;
      case "steps": blocks.push({ t: 3, ordered: true, items: b.items.map(text => ({ html: escapeHTML(text) })) }); break;
      case "link": blocks.push({ t: 2, html: `<a href="${escapeHTML(b.href)}">${escapeHTML(b.text)}</a>` }); break;
      case "table": blocks.push({ t: 5, head: b.columns, rows: b.rows.map(row => row.map(cell => escapeHTML(cell))) }); break;
      case "code": {
        const lang = Object.hasOwn(bundledLanguages, b.language) ? b.language : "text";
        blocks.push({ t: 4, lang, html: highlighter.codeToHtml(b.text, { lang, theme: "vitesse-dark" }) });
      }
    }
  }
  const overview = page.slug === "overview";
  return { path: overview ? "README" : page.slug, overview, title: page.title, headings, blocks, excerpt: page.summary, html: "" };
}

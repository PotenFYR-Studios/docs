import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import Ajv from "ajv";
import { escapeHTML } from "bun";
import { existsSync, readFileSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import MarkdownIt from "markdown-it";
import { codeBlock } from "./code";
import type { Highlighter } from "shiki";
import type { Block, RepoMeta } from "../src/data/types";
import website from "../public/website.schema.json";
import github from "../public/github.schema.json";
import schema from "../public/docs.schema.json";

export type Section =
  | { type: "architecture"; stages: string[] }
  | { type: "details"; title: string; text: string }
  | { type: "source"; path: string; text: string }
  | { type: "image"; src: string; alt: string }
  | { type: "heading"; text: string; level?: number }
  | { type: "paragraph" | "note" | "quote"; text: string }
  | { type: "code"; language: string; text: string }
  | { type: "link"; href: string; text: string }
  | { type: "steps" | "bullets"; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] };
export type ProjectPage = { slug: string; title: string; summary: string; blocks: Section[] };
export type Project = { logo?: string; cover?: string; category: string; pages: ProjectPage[] };
const ajv = new Ajv();
const valid = ajv.compile<Project>(schema);
const md = new MarkdownIt({ html: true, linkify: false, typographer: false });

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

/* -------------------------------------------------------------------------- */
/* Markdown -> schema blocks (used for Markdown files discovered under docs/) */
/* -------------------------------------------------------------------------- */

function inlineText(tok: any): string {
  if (!tok?.children?.length) return String(tok?.content ?? "").replace(/[ \t]+/g, " ").trim();
  let out = "";
  const links: Array<{ start: number; href: string }> = [];
  for (const child of tok.children) {
    switch (child.type) {
      case "text":
      case "code_inline":
        out += String(child.content ?? "");
        break;
      case "softbreak":
      case "hardbreak":
        out += " ";
        break;
      case "image":
        out += String(child.content ?? "");
        break;
      case "html_inline":
        out += String(child.content ?? "").replace(/<[^>]*>/g, "");
        break;
      case "link_open":
        links.push({ start: out.length, href: String(child.attrGet?.("href") ?? "") });
        break;
      case "link_close": {
        const open = links.pop();
        if (open && /^https?:\/\//i.test(open.href)) {
          const text = out.slice(open.start).trim();
          if (text && text !== open.href && !text.includes(open.href)) out += ` (${open.href})`;
        }
        break;
      }
      default:
        if (typeof child.content === "string" && child.content) out += child.content;
        break;
    }
  }
  return out.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, " ").trim();
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}

function listFromTokens(tokens: any[], openIndex: number): { section: Section | null; next: number } {
  const ordered = tokens[openIndex]!.type === "ordered_list_open";
  const closeType = ordered ? "ordered_list_close" : "bullet_list_close";
  const items: string[] = [];
  let j = openIndex + 1;
  while (j < tokens.length) {
    const tok = tokens[j]!;
    if (tok.type === closeType) break;
    if (tok.type === "list_item_open") {
      const parts: string[] = [];
      let k = j + 1;
      let nestedDepth = 0;
      while (k < tokens.length) {
        const t = tokens[k]!;
        if (t.type === "list_item_open") { nestedDepth++; k++; continue; }
        if (t.type === "list_item_close") { if (nestedDepth === 0) break; nestedDepth--; k++; continue; }
        if (nestedDepth > 0) { k++; continue; }
        if (t.type === "inline") {
          const text = inlineText(t);
          if (text) parts.push(text);
        } else if (t.type === "fence" || t.type === "code_block") {
          const text = String(t.content ?? "").trim();
          if (text) parts.push(text);
        } else if (t.type === "bullet_list_open" || t.type === "ordered_list_open") {
          const sub = listFromTokens(tokens, k);
          const subItems = sub.section && "items" in sub.section ? sub.section.items : [];
          for (const item of subItems) parts.push("– " + item);
          k = sub.next;
        }
        k++;
      }
      if (parts.length) items.push(parts.join(" — "));
      j = k;
    }
    j++;
  }
  return {
    section: items.length ? { type: ordered ? "steps" : "bullets", items } : null,
    next: j,
  };
}

export function markdownToSections(raw: string, fallbackTitle = "Documentation"): {
  title: string;
  summary: string;
  sections: Section[];
  assets: string[];
} {
  const tokens = md.parse(raw, {});
  const sections: Section[] = [];
  const assets: string[] = [];
  let title = "";
  let firstHeading = "";

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    const inline = tokens[i + 1];
    if (tok.type === "heading_open") {
      const level = Number(String(tok.tag ?? "h2").slice(1));
      const text = inline?.type === "inline" ? inlineText(inline) : "";
      if (text) {
        if (!firstHeading) firstHeading = text;
        if (level === 1 && !title && sections.length === 0) title = text;
        else {
          const clamped = Math.min(4, Math.max(2, level));
          sections.push(clamped === 2 ? { type: "heading", text } : { type: "heading", text, level: clamped });
        }
      }
      i++;
      continue;
    }

    if (tok.type === "paragraph_open") {
      const children = (inline?.children ?? []) as any[];
      const images = children.filter(child => child.type === "image");
      const text = inline ? inlineText(inline) : "";
      if (images.length && !text.replace(/\s/g, "")) {
        for (const image of images) {
          const src = String(image.attrGet?.("src") ?? "");
          if (/^assets\/[a-z0-9_-]+\.png$/.test(src)) {
            sections.push({ type: "image", src, alt: String(image.content ?? "").trim() || "Image" });
            assets.push(src);
          }
        }
      } else if (text) {
        sections.push({ type: "paragraph", text });
      }
      i++;
      continue;
    }

    if (tok.type === "fence" || tok.type === "code_block") {
      const text = String(tok.content ?? "").replace(/\n$/, "");
      if (text.trim()) {
        const info = (String(tok.info ?? "").trim().split(/\s+/)[0] ?? "").toLowerCase();
        const language = /^[a-z0-9_+-]+$/.test(info) ? info : "text";
        sections.push({ type: "code", language, text });
      }
      continue;
    }

    if (tok.type === "bullet_list_open" || tok.type === "ordered_list_open") {
      const result = listFromTokens(tokens, i);
      if (result.section) sections.push(result.section);
      i = result.next;
      continue;
    }

    if (tok.type === "blockquote_open") {
      const parts: string[] = [];
      let depth = 0;
      let j = i;
      while (j < tokens.length) {
        const t = tokens[j]!;
        if (t.type === "blockquote_open") depth++;
        if (t.type === "blockquote_close") { depth--; if (depth === 0) break; }
        if (t.type === "inline") {
          const text = inlineText(t);
          if (text) parts.push(text);
        }
        j++;
      }
      i = j;
      const text = parts.join("\n\n").trim();
      if (text) sections.push({ type: "quote", text });
      continue;
    }

    if (tok.type === "table_open") {
      let head: string[] = [];
      const body: string[][] = [];
      let row: string[] | null = null;
      let inHead = false;
      let j = i;
      for (; j < tokens.length; j++) {
        const t = tokens[j]!;
        if (t.type === "thead_open") inHead = true;
        if (t.type === "tbody_open") inHead = false;
        if (t.type === "tr_open") row = [];
        if (t.type === "inline" && row) row.push(inlineText(t));
        if (t.type === "tr_close" && row) {
          if (inHead) head.push(...row);
          else body.push(row);
          row = null;
        }
        if (t.type === "table_close") break;
      }
      const columns = head.map((cell, index) => cell || `Column ${index + 1}`);
      if (columns.length && body.length) {
        sections.push({
          type: "table",
          columns,
          rows: body.map(cells => columns.map((_, index) => cells[index] ?? "")),
        });
      }
      i = j;
      continue;
    }

    if (tok.type === "html_block") {
      const rawHtml = String(tok.content ?? "");
      if (!/img\.shields\.io|komarev\.com|ghpvc|star-history|contrib\.rocks|capsule-render|readme-typing/i.test(rawHtml)) {
        const text = stripHtml(rawHtml);
        if (text) sections.push({ type: "paragraph", text });
      }
      continue;
    }
  }

  const resolvedTitle = title || firstHeading || fallbackTitle;
  const firstText = sections.find(section => section.type === "paragraph" || section.type === "quote" || section.type === "bullets" || section.type === "steps");
  let summary = "";
  if (firstText) {
    summary = firstText.type === "paragraph" || firstText.type === "quote"
      ? firstText.text
      : firstText.type === "bullets" || firstText.type === "steps" ? firstText.items.join("; ") : "";
  }
  summary = summary.replace(/\s+/g, " ").trim();
  if (!summary) summary = `Documentation for ${resolvedTitle}.`;
  if (summary.length > 500) summary = summary.slice(0, 497).trimEnd() + "...";
  return { title: resolvedTitle, summary, sections, assets };
}

function slugForFile(rel: string): string {
  const base = rel.replace(/\.(md|markdown)$/i, "").replace(/\\/g, "/");
  const last = base.split("/").pop() ?? base;
  if (base.toLowerCase() === "readme") return "project-reference";
  if (last.toLowerCase() === "index") return base.split("/").slice(0, -1).join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "documentation-index";
  return base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "documentation";
}

function listDocsMarkdown(name: string, mode: string, sha: string | undefined, defaultBranch: string): string[] {
  if (mode === "--local") {
    const dir = join(import.meta.dir, "..", "..", name, "docs");
    if (!existsSync(dir)) return [];
    const found: string[] = [];
    const walk = (current: string, prefix: string) => {
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const abs = join(current, entry.name);
        const rel = prefix ? prefix + "/" + entry.name : entry.name;
        if (entry.isDirectory()) walk(abs, rel);
        else if (/\.(md|markdown)$/i.test(entry.name)) found.push(rel);
      }
    };
    walk(dir, "");
    return found.sort();
  }
  if (mode === "--public") {
    try {
      const ref = sha ?? "refs/heads/" + defaultBranch;
      const raw = execFileSync("gh", ["api", `repos/PotenFYR-Studios/${name}/git/trees/${ref}?recursive=1`, "--jq", ".tree[].path"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
      return raw.split(/\r?\n/).filter(path => /^docs\/.+\.(md|markdown)$/i.test(path)).map(path => path.slice(5)).sort();
    } catch {
      return [];
    }
  }
  return [];
}

type Card = { summary: string; category?: string; featured?: boolean; tags?: string[] };
const validators = { website: ajv.compile<Card>(website), github: ajv.compile<Card>(github) };

export function branchSlug(slug: string, ref: string) {
  return slug + "--ref-" + createHash("sha256").update(ref).digest("hex").slice(0, 12);
}

export function branches(repo: RepoMeta, mode: string): { name: string; sha: string }[] {
  const name = repo.repo.split("/").pop()!;
  let list: { name: string; sha: string }[] = [];
  if (mode === "--public") {
    const raw = execFileSync("gh", ["api", "repos/PotenFYR-Studios/" + name + "/branches?per_page=100", "--paginate", "--slurp"], { encoding: "utf8" });
    list = JSON.parse(raw).flat().map((b: any) => ({ name: b.name, sha: b.commit.sha }));
  } else if (mode === "--local") {
    const cwd = join(import.meta.dir, "../..", name);
    if (!existsSync(join(cwd, ".git"))) return [];
    const refs = execFileSync("git", ["for-each-ref", "--format=%(objectname) %(refname:strip=3)", "refs/remotes/origin"], { cwd, encoding: "utf8" });
    list = refs.trim().split(/\r?\n/).filter(Boolean).map(line => ({ sha: line.split(" ")[0]!, name: line.split(" ")[1]! }));
  }
  return list.filter(b => b.name !== "HEAD" && /^[a-f0-9]{40}$/.test(b.sha));
}

export async function projectDocs(repo: RepoMeta & { parent?: string }, mode: string, hasOverview: boolean, sha?: string) {
  const name = repo.repo.split("/").pop()!;
  if (!/^[\w.-]+$/.test(name) || name === "." || name === ".." || repo.repo !== "https://github.com/PotenFYR-Studios/" + name) throw Error("Invalid repository");
  async function read(file: string) {
    if (mode === "--local") {
      if (sha) {
        const cwd = join(import.meta.dir, "..", "..", name);
        const result = spawnSync("git", ["cat-file", "blob", sha + ":docs/" + file], { cwd, maxBuffer: 4_000_000 });
        if (result.error) throw result.error;
        return result.status === 0 ? result.stdout : undefined;
      }
      const path = join(import.meta.dir, "..", "..", name, "docs", file);
      if (existsSync(path)) return readFileSync(path);
    } else if (mode === "--public") {
      const encoded = file.split("/").map(encodeURIComponent).join("/");
      const response = await fetch(`https://raw.githubusercontent.com/PotenFYR-Studios/${name}/${sha ?? "refs/heads/" + repo.defaultBranch}/docs/${encoded}`, {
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
    const raw = await read("docs.json");
    if (repo.parent && !raw) return { files: [], project: undefined, gallery: [], website: undefined, github: undefined, logo: undefined, cover: undefined };
    const [website, github] = await Promise.all([card("website"), card("github")]);
    const project = raw ? parseProject(raw.toString(), hasOverview) : undefined;
    const assets = new Set<string>();
    if (project?.logo) assets.add(project.logo);
    if (project?.cover) assets.add(project.cover);
    for (const page of project?.pages ?? []) {
      for (const block of page.blocks) if (block.type === "image") assets.add(block.src);
    }

    /* Auto-discover Markdown files under docs/ so every documentation file in the repository is published. */
    const markdownPages: ProjectPage[] = [];
    const usedSlugs = new Set((project?.pages ?? []).map(page => page.slug));
    for (const rel of listDocsMarkdown(name, mode, sha, repo.defaultBranch)) {
      const bytes = await read(rel);
      if (!bytes) continue;
      const parsed = markdownToSections(bytes.toString("utf8"), rel.replace(/\.(md|markdown)$/i, "").split("/").pop()!.replace(/[-_]+/g, " "));
      if (!parsed.sections.length) continue;
      let slug = slugForFile(rel);
      if (["index", "index.html", "readme"].includes(slug)) slug = "documentation";
      if (usedSlugs.has(slug)) {
        let n = 2;
        while (usedSlugs.has(`${slug}-${n}`)) n++;
        slug = `${slug}-${n}`;
      }
      usedSlugs.add(slug);
      for (const asset of parsed.assets) assets.add(asset);
      markdownPages.push({ slug, title: parsed.title, summary: parsed.summary, blocks: parsed.sections });
    }
    const finalProject: Project | undefined = project
      ? { ...project, pages: [...project.pages, ...markdownPages] }
      : markdownPages.length
        ? { category: "Security & APIs", pages: markdownPages }
        : undefined;

    const required = new Set(assets);
    const icon = finalProject?.logo ?? "assets/logo.png";
    assets.add(icon);
    const urls = new Map<string, string>();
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
      const version = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
      urls.set(file, `/showcase/${repo.name}/${file}?v=${version}`);
    }
    const logo = urls.get(icon);
    const gallery = ["assets/preview.png", "assets/detail.png"].filter(file => files.includes(file)).map(file => urls.get(file)!);
    const cover = finalProject?.cover;
    return { project: finalProject, website, github, files, gallery, logo, urls, cover: cover ? urls.get(cover) : gallery[0] };
  } catch (error) {
    throw Error(name + "/docs: " + String(error));
  }
}

export function projectPage(slug: string, page: Project["pages"][number], highlighter: Highlighter, repo?: RepoMeta, urls?: Map<string, string>) {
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
        const level = b.level && b.level >= 2 && b.level <= 4 ? b.level : 2;
        const heading = { id, level, text: b.text };
        headings.push(heading);
        blocks.push({ t: 1, ...heading });
        break;
      }
      case "image": blocks.push({ t: 7, src: urls?.get(b.src) ?? `/showcase/${slug}/${b.src}`, alt: b.alt }); break;
      case "paragraph": blocks.push({ t: 2, html: escapeHTML(b.text) }); break;
      case "note": blocks.push({ t: 6, html: escapeHTML(b.text) }); break;
      case "quote": blocks.push({ t: 13, html: escapeHTML(b.text).replace(/\n/g, "<br>") }); break;
      case "steps": blocks.push({ t: 3, ordered: true, items: b.items.map(text => ({ html: escapeHTML(text) })) }); break;
      case "bullets": blocks.push({ t: 3, ordered: false, items: b.items.map(text => ({ html: escapeHTML(text) })) }); break;
      case "link": blocks.push({ t: 2, html: `<a href="${escapeHTML(b.href)}">${escapeHTML(b.text)}</a>` }); break;
      case "table": blocks.push({ t: 5, head: b.columns, rows: b.rows.map(row => row.map(cell => escapeHTML(cell))) }); break;
      case "code": {
        blocks.push(codeBlock(highlighter, b.text, b.language));
        break;
      }
    }
  }
  const overview = page.slug === "overview";
  return { path: overview ? "README" : page.slug, overview, title: page.title, headings, blocks, excerpt: page.summary, html: "" };
}

import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
// Argument array, no shell: the jq filter is passed identically on Windows and POSIX.
const raw = execFileSync(
  "gh",
  [
    "api",
    "orgs/PotenFYR-Studios/repos?per_page=100",
    "--jq",
    "[.[] | {name, description, stargazers_count, language, topics, homepage_url: .homepage, archived, fork, default_branch, pushed_at, private}]",
  ],
  { encoding: "utf8" }
);
// Public, non-fork repos only: an org member's token also returns private repos,
// and this file is committed to a public repository.
const repos = JSON.parse(raw).filter((r: any) => !r.fork && !r.private);
const meta: Record<string, any> = {};
const slug = (n: string) => n.toLowerCase().replace(/^\./, "").replace(/-studios$/, "");
// .github => treat as org-profile, skip; map homepages/domains
const skip = new Set([".github", "docs"]);
for (const r of repos) {
  if (skip.has(r.name)) continue;
  meta[slug(r.name)] = {
    name: slug(r.name),
    label: r.name === ".web" ? "PotenFYR Studio Website" : r.name,
    repo: `https://github.com/PotenFYR-Studios/${r.name}`,
    description: r.description ?? "",
    stars: r.stargazers_count,
    language: r.language ?? "",
    topics: (r.topics ?? []).slice(0, 6),
    pushedAt: r.pushed_at,
    defaultBranch: r.default_branch,
  };
}
mkdirSync(join(ROOT, "src/data"), { recursive: true });
writeFileSync(join(ROOT, "src/data/repos.json"), JSON.stringify(meta, null, 2));
console.log("repos.json written:", Object.keys(meta).length, "repos");

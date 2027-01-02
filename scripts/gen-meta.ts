import { fileURLToPath } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
// Collect every page of the public organization repository list before replacing the snapshot.
// Repositories that became private, were archived out of the public listing, or were deleted are
// therefore dropped from repos.json (and from the build) on the next sync.
const raw = execFileSync(
  "gh",
  [
    "api",
    "orgs/PotenFYR-Studios/repos?type=public&per_page=100&sort=full_name",
    "--paginate", "--slurp",
  ],
  { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
);
// Public, non-fork repos only: an org member's token also returns private repos,
// and this file is committed to a public repository.
const repos = JSON.parse(raw).flat().filter((r: any) => !r.fork && r.private === false && r.visibility === "public" && r.owner?.login === "PotenFYR-Studios");
repos.sort((a: any, b: any) => a.name.localeCompare(b.name));
const meta: Record<string, any> = Object.create(null);
const slug = (n: string) => n.toLowerCase().replace(/^\./, "").replace(/-studios$/, "");
for (const r of repos) {
  if (!/^[a-z0-9_-][a-z0-9_.-]*$/.test(slug(r.name)) || Object.hasOwn(meta, slug(r.name))) throw Error("Invalid or duplicate project slug");
  meta[slug(r.name)] = {
    name: slug(r.name),
    label: ({ ".web": "Studio Website", ".github": "Organization Profile", docs: "Docs Hub" } as Record<string, string>)[r.name] ?? r.name,
    repo: `https://github.com/PotenFYR-Studios/${r.name}`,
    description: r.description ?? "",
    stars: r.stargazers_count,
    language: r.language ?? "",
    topics: (r.topics ?? []).slice(0, 6),
    pushedAt: r.pushed_at,
    defaultBranch: r.default_branch,
  };
}
if (!Object.keys(meta).length) throw Error("Empty public catalog");
mkdirSync(join(ROOT, "src/data"), { recursive: true });
writeFileSync(join(ROOT, "src/data/repos.json"), JSON.stringify(meta, null, 2) + "\n");
console.log("repos.json written:", Object.keys(meta).length, "repos");

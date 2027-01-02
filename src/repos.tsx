/*
 * repos.tsx-/repos catalog with client-side search + category filter
 * (?cat=), and the per-repo docs reader at /repo/<slug>[/…path] with a
 * file-tree sidebar, TOC rail, prev/next, and lazy-loaded content chunk.
 */
import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, BookOpen, ChevronRight, FileText, FolderTree,
  ListTree, Search, Star, GitBranch, Tag, Copy, Images, X,
} from "lucide-react";
import { GithubMark } from "~/lib/icons";
import { Link, useRouteParts, RouterCtx } from "./router";
import { registry, repoBySlug, loadRepoContent, type LoadedPage, type RepoEntry } from "~/data/types";
import { BlurFade, MagicCard, ScrollProgress } from "./magicui";
import { ServerIllustration } from "./server-illustration";
import { ProjectIcon } from "./project-icon";
import { DocBlocks } from "./doc-blocks";
import { cn } from "~/lib/utils";
import { useAppStore } from "./app-store";

/* ============================ /repos catalog ============================ */

function useQueryParam(name: string): [string | null, (v: string | null) => void] {
  const read = React.useCallback((): string | null => {
    try {
      // query lives in location.search after history-API navigation, or in the
      // hash query on 404-redirect boot (GH Pages)
      const search = typeof window === "undefined" ? "" : window.location.search || "";
      if (search) return new URLSearchParams(search).get(name);
      const hash = window.location.hash || "";
      const q = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
      return new URLSearchParams(q).get(name);
    } catch { return null; }
  }, [name]);
  const [value, setValue] = React.useState<string | null>(read);
  React.useEffect(() => {
    const on = () => setValue(read());
    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", on);
      window.addEventListener("popstate", on);
      // pushState does not fire popstate; poll cheaply on navigation-adjacent clicks
      window.addEventListener("click", () => setTimeout(on, 0));
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("hashchange", on);
        window.removeEventListener("popstate", on);
      }
    };
  }, [read]);
  return [value, setValue];
}

export function ReposIndex(): React.ReactElement {
  const [catParam] = useQueryParam("cat");
  const [cat, setCat] = React.useState<string | null>(catParam);
  const [q, setQ] = React.useState("");
  React.useEffect(() => setCat(catParam), [catParam]);

  const list = registry.repos.filter((r) => {
    if (cat && r.category !== cat) return false;
    if (!q) return true;
    const l = q.toLowerCase();
    return r.slug.includes(l) || r.label.toLowerCase().includes(l) || r.description.toLowerCase().includes(l) || r.topics.some((t) => t.includes(l));
  });

  return (
    <main className="relative mx-auto max-w-[1680px] px-5 pb-20 pt-28 sm:px-8 lg:px-10">
      <BlurFade>
        <div className="relative"><ServerIllustration /><h1 className="text-3xl font-extrabold tracking-tight text-rog-ghost sm:text-4xl">
          Project previews
        </h1>
        <p className="mt-2 text-[14.5px] text-rog-dim">{registry.stats.pages} documentation pages across {registry.repos.length} repos.</p></div>
      </BlurFade>

      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rog-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Filter projects" placeholder="Filter projects…"
            className="w-64 rounded-xl border border-rog-line bg-rog-panel/60 py-2.5 pl-9 pr-3 text-[13.5px] text-rog-ghost outline-none backdrop-blur placeholder:text-rog-dim/70 focus:border-rog-sky/60"
          />
        </div>
        <Chip active={!cat} onClick={() => setCat(null)}>All</Chip>
        {registry.categories.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>{c}</Chip>
        ))}
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {list.map((r, i) => (
          <BlurFade key={r.slug} delay={Math.min(i * 0.04, 0.3)}>
            <MagicCard className="h-full rounded-2xl">
              <Link to={`/repo/${r.slug}`} className="group flex h-full flex-col rounded-2xl border border-rog-line bg-rog-panel/40 p-5 transition-all hover:border-rog-sky/40">
                {r.cover && <img src={r.cover} alt="" loading="lazy" className="mb-4 aspect-[8/5] w-full rounded-lg object-contain" />}
                <div className="flex items-center gap-3">
                  <ProjectIcon repo={r} />
                  <span className="flex-1 truncate text-[15px] font-bold text-rog-ghost">{r.label}</span>
                  <span className="flex shrink-0 items-center gap-1 text-[11.5px] text-rog-dim"><Star className="h-3 w-3 text-rog-sky" />{r.stars}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-[13px] text-rog-dim">{r.blurb || r.description}</p>
                <div className="mt-auto pt-4 text-[11.5px] text-rog-dim">{r.pageList.length} page{r.pageList.length === 1 ? "" : "s"} · {r.category}</div>
              </Link>
            </MagicCard>
          </BlurFade>
        ))}
        {list.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-rog-line p-14 text-center text-rog-dim">
            Nothing matches “{q}”. <span className="text-rog-sky">Try fewer words.</span>
          </div>
        )}
      </div>
    </main>
  );
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
        active ? "border-rog-sky/70 bg-rog-deep text-rog-frost" : "border-rog-line bg-rog-panel/40 text-rog-dim hover:text-rog-frost"
      )}
    >
      {children}
    </button>
  );
}

/* ============================ /repo/<slug> reader ============================ */

type Loader = { page?: LoadedPage; loading: boolean; notFound?: boolean };

export function RepoDoc(): React.ReactElement {
  const parts = useRouteParts(); // ["repo", slug, ...path]
  const slug = parts[1] ?? "";
  const pathTail = parts.slice(2).join("/");
  const repo = repoBySlug(slug);
  const [state, setState] = React.useState<Loader>({ loading: true });

  React.useEffect(() => {
    if (!repo) return;
    let dead = false;
    setState({ loading: true });
    loadRepoContent(slug)
      .then((data) => {
        if (dead) return;
        const target = pathTail ? data.pages.find((p) => p.path.toLowerCase() === pathTail.toLowerCase()) : data.pages.find((p) => p.path === repo.default);
        const page = target;
        setState({ page, loading: false, notFound: !page });
      })
      .catch(() => { if (!dead) setState({ loading: false, notFound: true }); });
    return () => {
      dead = true;
    };
  }, [slug, pathTail]);

  if (!repo) return <RepoNotFound slug={slug} />;
  return <RepoReader key={repo.slug} repo={repo} state={state} />;
}

function Walkthrough({ repo }: { repo: RepoEntry }) {
  const [index, setIndex] = React.useState(0);
  const images = repo.gallery ?? [];
  if (!images.length) return null;
  return (
    <figure className="overflow-hidden rounded-xl border border-rog-line bg-rog-black">
      <div className="flex motion-safe:transition-transform motion-safe:duration-500" style={{ transform: `translateX(-${100 * index}%)` }}>
        {images.map((image, i) => (
          <a key={image} href={image} tabIndex={i === index ? 0 : -1} aria-hidden={i !== index} className="w-full shrink-0">
            <img src={image} alt={`${repo.label} walkthrough, step ${i + 1}`} width="1280" height="800" className="aspect-[8/5] w-full object-contain"/>
          </a>
        ))}
      </div>
      <figcaption className="flex items-center justify-between gap-3 border-t border-rog-line px-4 py-2 text-sm text-rog-dim">
        <span aria-live="polite">
          {repo.pageList.some(p => p.path === "walkthrough")
            ? <Link to={`/repo/${repo.slug}/walkthrough/`} className="text-rog-glow hover:underline">View walkthrough</Link>
            : "Example walkthrough"} · {index + 1} of {images.length}
        </span>
        {images.length > 1 && <div className="flex gap-2">
          <button aria-label="Previous image" className="rounded-lg p-3 text-rog-frost hover:bg-rog-panel" onClick={() => setIndex((index + images.length - 1) % images.length)}><ArrowLeft size={18}/></button>
          <button aria-label="Next image" className="rounded-lg p-3 text-rog-frost hover:bg-rog-panel" onClick={() => setIndex((index + 1) % images.length)}><ArrowRight size={18}/></button>
        </div>}
      </figcaption>
    </figure>
  );
}

function RepoReader({ repo, state }: { repo: RepoEntry; state: Loader }) {
  const { navigate } = React.useContext(RouterCtx);
  const [copy, setCopy] = React.useState("Copy link");
  const page = state.page;
  const tour = React.useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = React.useState("");
  const versions = [...registry.repos, ...registry.branches].filter(r => r.repo === repo.repo);
  const guides = repo.pageList.filter(p => !filter.trim() ||
    [p.overview ? "Overview" : p.title, ...p.headings.map(h => h.text)].join(" ").toLowerCase().includes(filter.trim().toLowerCase()));
  const source = repo.repo + "/tree/" + repo.branch.split("/").map(encodeURIComponent).join("/");

  React.useEffect(() => {
    setFilter("");
    setCopy("Copy link");
    if (!page) return;
    document.title = [page.overview ? "" : page.title, repo.label, repo.parent && repo.branch, "PotenFYR Docs"].filter(Boolean).join(" · ");
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [page, repo.label]);

  const idx = page && repo.pageList.findIndex((p) => p.path === page.path);
  const prev = idx !== undefined && idx > 0 ? repo.pageList[idx - 1] : null;
  const next = idx !== undefined && idx >= 0 && idx < repo.pageList.length - 1 ? repo.pageList[idx + 1] : null;

  return (
    <main className="pt-[61px] pb-20">
      <ScrollProgress />
      <section className="guide-banner">
        <div className="relative mx-auto max-w-[1680px] px-5 py-9 sm:px-8 lg:px-10 md:py-11">
          <div className="flex items-center gap-2 text-[13px] font-medium text-indigo-200">
            <Bread to="/">Guides</Bread><ChevronRight size={13}/><Bread to="/repos">{repo.category}</Bread>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <ProjectIcon repo={repo}/>
            {page?.overview ? <h1 className="text-[clamp(1.55rem,4vw,3.25rem)] leading-tight font-semibold tracking-[-.045em] text-white [overflow-wrap:anywhere]">{repo.label}</h1>
              : <Link className="text-2xl font-semibold" to={"/repo/"+repo.slug}>{repo.label}</Link>}
          </div>
          <p className="mt-3 max-w-xl text-base leading-7 text-[#d5daec]">{repo.blurb}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-medium text-[#e4e7fa] sm:gap-6">
            {repo.gallery?.length ? <button onClick={()=>tour.current?.showModal()} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 font-semibold text-[#171633] hover:bg-indigo-100"><Images size={16}/>View walkthrough</button> : null}
                      <a href={source} className="flex items-center gap-2 hover:text-white"><GithubMark className="size-4"/>Source</a>
          <a href={repo.repo + "/releases"} className="flex items-center gap-2 hover:text-white"><Tag size={15}/>Releases</a>
          <button className="flex items-center gap-2 hover:text-white" aria-live="polite" onClick={async () => {
            try { await navigator.clipboard.writeText(location.href); setCopy("Copied"); }
            catch { setCopy("Copy from address bar"); }
          }}><Copy size={15}/>{copy}</button>
          </div>
          <dialog ref={tour} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,960px)] rounded-2xl border border-rog-line bg-rog-black text-white backdrop:bg-black/80" aria-label="Project walkthrough">
            <div className="flex items-center justify-between px-4 py-2 text-sm">{repo.label} walkthrough<button className="p-2" onClick={()=>tour.current?.close()} aria-label="Close walkthrough"><X size={18}/></button></div>
            <Walkthrough key={repo.slug} repo={repo} />
          </dialog>
        </div>
      </section>
      <div className="mx-auto flex max-w-[1680px] flex-col gap-6 px-5 pt-8 sm:px-8 lg:flex-row lg:gap-8 lg:px-10 xl:gap-10 2xl:gap-12">
        <aside className="sticky top-[60px] z-20 min-w-0 bg-rog-void py-2 lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-56 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:py-0 lg:pr-1 xl:w-60">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            <label className="flex min-w-0 items-center gap-2 rounded-lg border border-rog-line bg-rog-deep px-3 py-2 text-rog-frost">
            <GitBranch size={15}/>
            <select aria-label="Documentation branch" value={repo.slug} className="min-w-0 flex-1 bg-rog-deep" onChange={e => {
              const next = versions.find(v => v.slug === e.target.value)!;
              const keep = page && !page.overview && next.pageList.some(p => p.path === page.path);
              navigate("/repo/" + next.slug + "/" + (keep ? page.path : ""));
            }}>
              {versions.map(v => <option key={v.slug} value={v.slug}>{v.branch}</option>)}
            </select>
          </label>
            <label className="flex min-w-0 items-center gap-2 rounded-lg border border-rog-line bg-rog-deep px-3 py-2 text-rog-frost lg:hidden">
              <BookOpen size={16}/>
              <select aria-label="Choose guide" className="min-w-0 flex-1 bg-rog-deep" value={page?.path ?? repo.default ?? ""} onChange={e=>{
                navigate("/repo/" + repo.slug + "/" + (e.target.value === repo.default ? "" : e.target.value));
              }}>
                {repo.pageList.map(p=><option key={p.path} value={p.path}>{p.overview ? "Overview" : p.title}</option>)}
              </select>
            </label>
          </div>
          <div className="hidden lg:block">
          <div className="mt-7 mb-1 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-rog-dim">
            <FolderTree className="h-3.5 w-3.5" /> Documentation
          </div>
          <input type="search" placeholder="Find a guide…" aria-label="Filter guides" value={filter} onChange={e=>setFilter(e.target.value)} className="my-3 w-full rounded-lg border border-rog-line bg-rog-black p-2 text-sm"/>
          {!guides.length && <p className="p-2 text-sm text-rog-dim">No matching guides</p>}
          <nav aria-label="Guides" className="space-y-0.5">
            {guides.map((p) => {
              const active = page?.path === p.path;
              const depth = p.path.includes("/") ? 1 : 0;
              return (
                <Link
                  key={p.path}
                  aria-current={active ? "page" : undefined}
                  to={`/repo/${repo.slug}/${p.path === repo.default ? "" : p.path}`}
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className={cn(
                    "relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                    depth > 0 && "ml-3 text-[12.5px]",
                    active ? "bg-[#172c49] font-semibold text-rog-frost" : "text-rog-dim hover:bg-rog-panel/60 hover:text-rog-frost"
                  )}
                >
                  {active && <motion.span layoutId="pp-side-active" className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-rog-sky" />}
                  <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{p.overview ? "Overview" : p.title}</span>
                </Link>
              );
            })}
          </nav>
          </div>
        </aside>

        {/* content */}
        <article className="min-w-0 w-full max-w-[68rem] self-center lg:self-start lg:flex-1">
          {state.loading && <SkeletonDoc />}
          {state.notFound && <div className="rounded-2xl border border-dashed border-rog-line p-12 text-center text-rog-dim">This page failed to load. <button className="text-rog-sky underline" onClick={() => navigate(`/repo/${repo.slug}`)}>Back to overview</button></div>}
          {page && (
            <motion.div key={page.path} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
              {!page.overview && <h1 className="mb-5 text-3xl font-semibold tracking-tight text-white">{page.title}</h1>}
              <DocBlocks blocks={page.overview && page.blocks[0]?.t === 2 && page.excerpt === repo.blurb ? page.blocks.slice(1) : page.blocks} suppressTitle={page.overview ? repo.label : page.title} />
              {/* prev / next */}
              <div className="mt-14 flex items-stretch justify-between gap-3">
                {prev ? (
                  <DocNavCard dir="prev" label={prev.overview ? "Overview" : prev.title} to={`/repo/${repo.slug}/${prev.path === repo.default ? "" : prev.path}`} />
                ) : <span />}
                {next ? (
                  <DocNavCard dir="next" label={next.overview ? "Overview" : next.title} to={`/repo/${repo.slug}/${next.path === repo.default ? "" : next.path}`} />
                ) : <span />}
              </div>
            </motion.div>
          )}
        </article>
        <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-44 shrink-0 self-start overflow-y-auto xl:flex xl:flex-col-reverse 2xl:w-52">
          <div className="mt-6 flex flex-col gap-3 border-t border-rog-line px-2 pt-5 text-sm text-rog-dim">
            <a className="hover:text-rog-frost" href={repo.repo + "/branches"}>All branches ↗</a>
            <a className="hover:text-rog-frost" href={repo.repo + "/actions"}>GitHub Actions ↗</a>
            <a className="hover:text-rog-frost" href={repo.repo + "/issues"}>Report an issue ↗</a>
          </div>
          {page && page.headings.filter((h) => h.level > 1 && h.level <= 3).length > 1 && (
            <div>
              <div className="mb-2 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-rog-dim">
                <ListTree className="h-3.5 w-3.5" /> On this page
              </div>
              <nav className="space-y-1 border-l border-rog-line pl-2">
                {page.headings.filter((h) => h.level > 1 && h.level <= 3).map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={cn("block rounded-lg px-2.5 py-1 text-[13px] text-rog-dim transition-colors hover:text-rog-frost", h.level === 3 && "pl-6")}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function Bread({ to, children }: { to: string; children: React.ReactNode }) {
  return <Link to={to} className="transition-colors hover:text-rog-frost">{children}</Link>;
}

function DocNavCard({ dir, label, to }: { dir: "prev" | "next"; label: string; to: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "group min-w-0 max-w-[48%] flex-1 [overflow-wrap:anywhere] rounded-2xl border border-rog-line bg-rog-panel/40 px-4 py-3.5 transition-colors hover:border-rog-sky/40",
        dir === "next" && "text-right"
      )}
    >
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-rog-dim" style={{ justifyContent: dir === "next" ? "flex-end" : "flex-start" }}>
        {dir === "prev" ? <ArrowLeft className="h-3 w-3" /> : null}
        {dir}
        {dir === "next" ? <ArrowRight className="h-3 w-3" /> : null}
      </div>
      <div className="mt-1 truncate text-[13.5px] font-semibold text-rog-frost/90 group-hover:text-rog-frost">{label}</div>
    </Link>
  );
}

function SkeletonDoc() {
  return (
    <div className="max-w-[68rem] animate-pulse space-y-4">
      {[92, 70, 96, 54, 84, 64, 90, 44].map((w, i) => (
        <div key={i} className="h-4 rounded-full bg-rog-panel" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

function RepoNotFound({ slug }: { slug: string }) {
  const { setDeckOpen } = useAppStore();
  return (
    <main className="relative grid min-h-[70vh] place-items-center px-4 pt-24">
      <div className="relative max-w-md text-center">
        <h1 className="text-4xl font-extrabold text-rog-ghost">No docs for “{slug}”</h1>
        <p className="mt-3 text-[14px] text-rog-dim">Wrong slug? Try the catalog, or open the command deck (⌘K) and run <code className="rounded bg-rog-panel px-1.5 py-0.5 font-mono text-[12px] text-rog-sky">ls</code>.</p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Link to="/repos" className="rounded-full border border-rog-line bg-rog-panel/70 px-5 py-2.5 text-[13px] font-semibold text-rog-frost/90 hover:border-rog-sky/50">Browse repos</Link>
          <button onClick={() => setDeckOpen(true)} className="rounded-full bg-rog-sky px-5 py-2.5 text-[13px] font-bold text-rog-void hover:bg-rog-glow">Open deck</button>
        </div>
      </div>
    </main>
  );
}

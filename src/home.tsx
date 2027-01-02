import * as React from "react";
import { ArrowRight, Boxes, Gamepad2, MessagesSquare, Search, ShieldCheck, LayoutGrid, FileText, BookOpen } from "lucide-react";
import { Link, RouterCtx } from "./router";
import { BorderBeam, MagicCard } from "./magicui";
import { ProjectIcon } from "./project-icon";
import { registry } from "~/data/types";

const categories = [
  { icon: Gamepad2, color: "#77d6bf" },
  { icon: Boxes, color: "#81bfff" },
  { icon: ShieldCheck, color: "#c3a6ff" },
  { icon: MessagesSquare, color: "#f8b77d" },
];

export function Home() {
  const { navigate } = React.useContext(RouterCtx);
  const input = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = (text: string) => terms.every(term => text.toLowerCase().includes(term));
  const results = registry.repos.flatMap(repo => {
    if (category && category !== repo.category) return [];
    const root = `/repo/${repo.slug}`;
    const project = matches([repo.label, repo.description, repo.blurb, ...repo.topics].join(" "));
    const titleMatches = (title: string) => Number(matches(repo.label + " " + title));
    const pages = query.trim() ? repo.pageList
      .filter(p => p.path !== repo.default && matches([repo.label, p.title, ...p.headings.map(h => h.text)].join(" ")))
      .sort((a, b) => titleMatches(b.title) - titleMatches(a.title)) : [];
    if (!project && !pages.length) return [];
    return [{ repo, pages, root, first: project ? root : root + "/" + pages[0]!.path }];
  });

  return (
    <main>
      <section className="guide-banner docs-home">
        <div className="relative mx-auto max-w-[1680px] px-5 pt-32 pb-10 sm:px-8 lg:px-10 md:pt-32 md:pb-14">
          <div className="relative z-10 md:w-[53%]">
            <p className="flex items-center gap-2 text-sm font-medium text-rog-glow"><BookOpen size={17}/> PotenFYR Studios</p>
            <h1 className="mt-4 text-[clamp(2rem,10vw,4.25rem)] md:text-[clamp(2rem,5.2vw,4.25rem)] leading-none font-semibold tracking-[-.055em] text-white">Documentation<span className="text-rog-sky">.</span></h1>
            <p className="mt-4 text-base leading-7 text-slate-200">Setup guides, configuration and API references for {registry.stats.repos} projects.</p>
            <form role="search" onSubmit={e => { e.preventDefault(); if (results[0]) navigate(results[0].first); }}
              className="relative mt-7 flex max-w-xl items-center gap-3 rounded-xl border border-[#414f70] bg-[#11152c]/95 px-4 shadow-xl focus-within:ring-2 focus-within:ring-rog-glow">
              <BorderBeam size={110} duration={9} className="motion-reduce:hidden" />
              <Search size={20} className="shrink-0 text-rog-glow" />
              <input ref={input} type="search" aria-keyshortcuts="/" aria-label="Search projects, guides and sections" value={query} onChange={e => setQuery(e.target.value)}
                placeholder={`Search ${registry.stats.pages} pages…`} className="h-14 min-w-0 flex-1 bg-transparent outline-none placeholder:text-rog-dim"/>
              {query ? <button disabled={!results.length} className="text-sm text-rog-frost disabled:opacity-40">Open ↵</button> :
                <kbd className="hidden sm:block rounded-md border border-white/15 bg-white/5 px-2 text-sm leading-6 text-rog-dim">/</kbd>}
            </form>
          </div>

        </div>
      </section>
      <div className="mx-auto max-w-[1680px] px-5 pb-20 sm:px-8 lg:px-10">
        <nav aria-label="Project categories" className="flex flex-wrap items-center justify-between gap-1 border-b border-rog-line py-4 sm:justify-start md:gap-3 md:py-6">
          <select aria-label="Project category" className="max-w-[58%] rounded-lg border border-rog-line bg-rog-deep px-2 py-2 text-sm sm:hidden" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All projects</option>
            {registry.categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <Link to="/repos" className="flex items-center gap-2 text-sm text-rog-glow sm:hidden">Previews <ArrowRight size={15}/></Link>
          {["", ...registry.categories].map((c,i) => {
            const Icon = categories[i-1]?.icon ?? LayoutGrid;
            return <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c}
              className="hidden items-center gap-2 rounded-lg px-2 sm:flex py-2 text-xs font-medium text-rog-dim transition-colors hover:bg-rog-panel aria-pressed:bg-[#1b3051] aria-pressed:text-[#aedaff] sm:px-3 sm:text-sm">
              <Icon size={16} color={categories[i-1]?.color}/>{c || "All projects"}
            </button>;
          })}
        </nav>
        <p role="status" className="sr-only">{results.length} matching projects</p>
        {!results.length && <p className="py-12">No matching guides. <button className="text-rog-glow underline" onClick={() => { setQuery(""); setCategory(""); }}>Clear filters</button></p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {results.map(({ repo, pages, root }) => (
            <MagicCard key={repo.slug} className="group flex flex-col rounded-2xl border border-rog-line bg-rog-black transition-colors hover:border-rog-sky/60 focus-within:border-rog-sky">
              <Link to={root} className="relative flex flex-1 flex-col gap-4 p-5 focus-visible:-outline-offset-4">
                <div className="flex items-center gap-3">
                  <ProjectIcon repo={repo} />
                  <h2 className="min-w-0 text-[17px] font-semibold tracking-tight text-rog-ghost [overflow-wrap:anywhere]">{repo.label}</h2>
                  <ArrowRight size={17} className="ml-auto shrink-0 text-rog-dim transition-transform group-hover:translate-x-1 group-hover:text-rog-glow"/>
                </div>
                <p className="line-clamp-2 text-sm leading-[1.6] text-rog-dim">{repo.blurb || repo.description}</p>
                <div className="mt-auto flex items-center gap-2 text-xs text-rog-dim">
                  <FileText size={14}/>{repo.pageList.length} {repo.pageList.length === 1 ? "page" : "pages"}
                  <span className="ml-auto">{repo.category}</span>
                </div>
              </Link>
              {pages.map(p => <Link className="relative border-t border-rog-line px-5 py-3 text-sm text-rog-glow hover:underline" key={p.path} to={root + "/" + p.path}>{p.title}</Link>)}
            </MagicCard>
          ))}
        </div>
      </div>
    </main>
  );
}


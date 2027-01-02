/*
 * doc-blocks.tsx - renders typed content blocks with the hub's own visual
 * language: gradient section rules, icon bullets, code cards, tinted callouts,
 * sticky key-value chips and wide tables. No markdown output is rendered.
 */
import * as React from "react";
import {
  Monitor, Server, Layers, ArrowRight, FileCode2, ArrowUpRight, AlertTriangle, Check, ChevronRight, CircleDot, Copy, Info, Lightbulb,
} from "lucide-react";
import type { Block } from "~/data/types";
import { cn } from "~/lib/utils";

/* ------------------------------- atoms ------------------------------- */

/** inline html from the build pipeline (links already point at hub routes) */
function Inline({ html, className }: { html: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function CodeCard({ block }: { block: Extract<Block, { t: 4 }> }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [status, setStatus] = React.useState("Copy");
  const [wrap, setWrap] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.querySelector("code")?.textContent ?? "");
      setStatus("Copied");
    } catch { setStatus("Select to copy"); }
    setTimeout(() => setStatus("Copy"), 1800);
  };
  return (
    <div className="group relative my-4 overflow-hidden rounded-xl border border-rog-line bg-[#0e1320]">
      <div className="flex items-center justify-between border-b border-rog-line/70 bg-rog-deep/70 px-4 py-2">
        <span className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full bg-rog-sky/80", block.lang !== "text" && "shadow-[0_0_8px_rgba(79,163,236,0.8)]")} />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rog-dim">{block.lang}</span>
        </span>
        <button className="ml-auto mr-3 text-xs text-rog-glow" aria-pressed={wrap} onClick={() => setWrap(!wrap)}>{wrap ? "Unwrap" : "Wrap"}</button>
        <button aria-live="polite" onClick={copy} className="flex items-center gap-1.5 rounded-lg border border-rog-line px-2.5 py-1 text-[11px] text-rog-dim transition-colors hover:border-rog-sky/50 hover:text-rog-frost">
          {status === "Copied" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {status}
        </button>
      </div>
      <div ref={ref} data-wrap={wrap} className="overflow-x-auto p-4 text-[13px] leading-relaxed" dangerouslySetInnerHTML={{ __html: block.html }} />
    </div>
  );
}

function Callout({ block }: { block: Extract<Block, { t: 6 }> }) {
  const text = block.html.toLowerCase();
  const tone = /warn|careful|danger|must not|never|don'?t|do not/.test(text)
    ? { Icon: AlertTriangle, cls: "border-amber-400/30 bg-amber-400/[0.06]", icon: "text-amber-300" }
    : /tip|pro tip|recommend|best practice|hint/.test(text)
      ? { Icon: Lightbulb, cls: "border-emerald-400/30 bg-emerald-400/[0.06]", icon: "text-emerald-300" }
      : { Icon: Info, cls: "border-rog-sky/35 bg-rog-sky/[0.06]", icon: "text-rog-sky" };
  return (
    <div className={cn("my-6 flex gap-3 rounded-2xl border px-5 py-4", tone.cls)}>
      <tone.Icon className={cn("mt-1 h-4.5 w-4.5 h-5 w-5 shrink-0", tone.icon)} />
      <div className="min-w-0 text-[14.5px] leading-relaxed text-[#b9c6dd]" dangerouslySetInnerHTML={{ __html: block.html }} />
    </div>
  );
}

function ListBlock({ block }: { block: Extract<Block, { t: 3 }> }) {
  const Tag = block.ordered ? "ol" : "ul";
  return (
    <Tag className={cn("my-5 space-y-3", !block.ordered && "list-none")}>
      {block.items.map((it, i) => (
        <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-[#c7d2e4]">
          {block.ordered ? (
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-rog-line bg-rog-deep font-mono text-[11px] font-bold text-rog-sky">
              {i + 1}
            </span>
          ) : (
            <CircleDot className="mt-[5px] h-3.5 w-3.5 shrink-0 text-rog-sky/70" />
          )}
          <div className="min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: it.html ?? "" }} />
        </li>
      ))}
    </Tag>
  );
}

function TableBlock({ block }: { block: Extract<Block, { t: 5 }> }) {
  if (block.kv) {
    return (
      <div className="my-6 grid gap-2 sm:grid-cols-2">
        {block.rows.map((r, i) => (
          <div key={i} className="rounded-xl border border-rog-line bg-rog-panel/50 px-4 py-3 transition-colors hover:border-rog-sky/40">
            <div className="font-mono text-[12px] font-semibold text-rog-frost">{r[0]}</div>
            <div className="mt-1 text-[13px] leading-relaxed text-rog-dim">{r[1]}</div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="pp-table-wrap my-6 overflow-hidden rounded-2xl border border-rog-line">
      <div className="overflow-x-auto" role="region" aria-label={block.head.join(", ") || "Table"} tabIndex={0}>
        <table className="w-full text-[13.5px]">
          {block.head.length > 0 && (
            <thead>
              <tr className="bg-rog-deep">
                {block.head.map((h, i) => (
                  <th scope="col" key={i} className="whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-rog-sky">{h}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {block.rows.map((r, i) => (
              <tr key={i} className={cn("border-t border-rog-line/70 transition-colors hover:bg-rog-panel/50", i % 2 === 1 && "bg-rog-panel/25")}>
                {r.map((c, j) => (
                  <td key={j} className={cn("px-4 py-3 align-top text-[#c4d1e3]", j === 0 && "font-medium text-rog-frost")}>
                    <Inline html={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ImageBlock({ block }: { block: Extract<Block, { t: 7 }> }) {
  return (
    <figure className="my-6">
      <img src={block.src} alt={block.alt || ""} loading="lazy" className="mx-auto max-h-[420px] rounded-xl border border-rog-line" />
      {block.alt ? <figcaption className="mt-2 text-center text-[12px] text-rog-dim">{block.alt}</figcaption> : null}
    </figure>
  );
}

function SectionHeading({ block }: { block: Extract<Block, { t: 1 }> }) {
  if (block.level === 1) {
    return <h1 className="mb-6 mt-2 text-3xl font-extrabold tracking-tight text-rog-ghost">{block.text}</h1>;
  }
  const size = block.level === 2 ? "text-[1.35rem]" : block.level === 3 ? "text-[1.25rem]" : "text-[1.05rem]";
  return (
    <h2
      id={block.id}
      data-doc-heading
      className={cn(
        "group relative mt-9 scroll-mt-28 first:mt-6",
        size,
        "font-bold tracking-tight text-rog-ghost"
      )}
    >
      <a href={`#${block.id}`}>
        {block.text}
      </a>
    </h2>
  );
}

/* ------------------------------- page renderer ------------------------------- */

function BlockNode({ block, i }: { block: Block; i: number }) {
  switch (block.t) {
    case 1: return <SectionHeading key={i} block={block} />;
    case 2: return <p key={i} className="my-4 text-[15.5px] leading-[1.8] text-[#c7d2e4]" dangerouslySetInnerHTML={{ __html: block.html }} />;
    case 3: return <ListBlock key={i} block={block} />;
    case 4: return <CodeCard key={i} block={block} />;
    case 5: return <TableBlock key={i} block={block} />;
    case 6: return <Callout key={i} block={block} />;
    case 7: return <ImageBlock key={i} block={block} />;
    case 8: return <hr key={i} className="my-10 border-rog-line/70" />;
    case 10: return (
      <ol aria-label="Architecture" className="flow" data-long={block.stages.length > 4}>
        {block.stages.map((stage, index) => {
          const Icon = index === 0 ? Monitor : index === block.stages.length - 1 ? Layers : Server;
          return <li key={index}>
            <span className="flow-icon"><Icon size={24} aria-hidden /></span>
            <span>{stage}</span>
            {index < block.stages.length-1 && <span className="flow-edge" aria-hidden><ArrowRight size={16}/></span>}
          </li>;
        })}
      </ol>
    );
    case 11: return <details className="my-3 rounded-xl border border-rog-line bg-rog-black px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium text-rog-frost">{block.title}</summary>
      <p className="mt-3 whitespace-pre-line leading-6 text-rog-dim">{block.text}</p>
    </details>;
    case 12: return <a href={block.href} className="source-link">
      <FileCode2 className="shrink-0" size={19}/><span className="min-w-0">{block.text}<code>{block.path}</code></span>
      <ArrowUpRight className="shrink-0" size={16}/>
    </a>;
    case 13: return <blockquote key={i} className="my-5 border-l-2 border-rog-sky/60 pl-4 text-[15px] italic leading-relaxed text-[#b9c6dd]" dangerouslySetInnerHTML={{ __html: block.html }} />;
    case 9: return <Cardish key={i} html={block.html} />;
    default: return null;
  }
}

function Cardish({ html }: { html: string }) {
  return (
    <div className="my-5 rounded-2xl border border-rog-line bg-rog-panel/40 p-5 text-[14.5px] leading-relaxed text-[#c7d2e4]" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** dominated by reading-time estimate + progress */
export function DocBlocks({ blocks, suppressTitle }: { blocks: Block[]; suppressTitle?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);

  // On overview pages the reader header already shows the repo name; drop a
  // leading H1 that would duplicate it.
  let start = 0;
  if (suppressTitle) {
    while (start < blocks.length) {
      const b = blocks[start]!;
      if (b.t === 8) { start++; continue; }
      const norm = (v: string) => v.replace(/[*_`]/g, "").trim().toLowerCase();
      if (b.t === 1 && b.level === 1 && norm(b.text) === norm(suppressTitle)) {
        start += 1;
        continue;
      }
      break;
    }
  }
  return (
    <div ref={ref} className="doc-blocks max-w-none">
      {blocks.slice(start).map((b, i) => <BlockNode key={i} block={b} i={i} />)}
    </div>
  );
}

/* small extension used by the reader's TOC scroll-spy */
export function Chevron(): React.ReactElement {
  return <ChevronRight />;
}

import { expect, test } from "bun:test";
import { createHighlighter } from "shiki";
import Ajv from "ajv";
import { parseProject, projectPage, branchSlug, projectDocs } from "./project-docs";

const page = {
  slug: "overview", title: "Guide", summary: "Install safely",
  blocks: [{ type: "paragraph", text: "<script>demo</script>" }],
};
function parse(pages: unknown[]) {
  return parseProject(JSON.stringify({ category: "Hosting Eggs", pages }));
}

test("JSON is rendered as text, including HTML-looking input", async () => {
  const highlighter = await createHighlighter({ themes: ["github-dark"], langs: [] });
  const output = projectPage("example", parse([page]).pages[0]!, highlighter);
  expect(output.blocks[1]).toEqual({ t: 2, html: "&lt;script&gt;demo&lt;/script&gt;" });
  highlighter.dispose();
});

test("invalid input cannot replace routes or inject links and files", () => {
  expect(parseProject(JSON.stringify({ category: "Hosting Eggs", pages: [{ ...page, slug: "walkthrough" }] }), true).pages).toHaveLength(1);
  expect(() => parse([page, page])).toThrow();
  expect(() => parse([{ ...page, slug: "other" }])).toThrow();
  expect(() => parse([page, { ...page, slug: "../bad" }])).toThrow();
  for (const block of [
    { type: "link", text: "demo", href: "javascript:alert(1)" },
    { type: "image", src: "../hidden.png", alt: "example" },
    { type: "table", columns: ["Name", "Value"], rows: [["A"]] },
    { type: "html", text: "raw" },
  ]) expect(() => parse([{ ...page, blocks: [block] }])).toThrow();
});

test("the authoring guide matches the schemas and all examples validate", async () => {
  const usage = await Bun.file(new URL("../USAGE.md", import.meta.url)).text();
  const documents = [...usage.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map(match => JSON.parse(match[1]!));
  expect(documents).toHaveLength(7);
  const ajv = new Ajv();
  for (const [i, name] of ["docs", "website", "github"].entries()) {
    const schema = await Bun.file(new URL("../public/" + name + ".schema.json", import.meta.url)).json();
    expect(documents[4+i]).toEqual(schema);
    const validate = ajv.compile(schema);
    for (const example of i === 0 ? documents.slice(0,2) : [documents[i+1]]) {
      expect(validate(example)).toBe(true);
      if (i === 0) parseProject(JSON.stringify(example));
    }
  }
});

test("branch paths are isolated, safe and stable", () => {
  const key = branchSlug("demo","release/v2");
  expect(key).toMatch(/^demo--ref-[a-f0-9]{12}$/);
  expect(key).toBe(branchSlug("demo","release/v2"));
  expect(key).not.toBe(branchSlug("demo","release-v2"));
  for (const block of [
    {type:"architecture",stages:["only"]},
    {type:"details",title:"missing body"},
    {type:"source",text:"bad file",path:"../private"},
    {type:"source",text:"bad file",path:"https://example.org"}
  ]) expect(() => parse([{...page,blocks:[block]}])).toThrow();
});

import { codeBlock } from "./code";
import { htmlToBlocks } from "./blocks";

test("code cards preserve literals, highlight imports and escape unknown code", async () => {
  const hl = await createHighlighter({themes:["github-dark"], langs:["json", "cpp", "typescript"]});
  const raw = '{"id":9007199254740993,"id":1.00,"text":"a,b:c"}';
  const block = codeBlock(hl, raw, "text");
  expect(block.lang).toBe("json");
  expect(block.html.replace(/<[^>]+>/g, "")).toContain('  "id": 9007199254740993,\n  "id": 1.00,');
  expect(codeBlock(hl, "int x;", "C++").lang).toBe("cpp");
  expect(codeBlock(hl, "<script>", "unknown").html).not.toContain("<script>");
  expect(codeBlock(hl, "{broken", "json").html.replace(/<[^>]+>/g, "")).toBe("{broken");
  const imported = htmlToBlocks('<pre><code class="language-typescript">let a = 1</code></pre>', hl);
  expect(imported.blocks[0]).toMatchObject({t:4, lang:"typescript"});
  hl.dispose();
});

test("public branch uses one commit for both cards and skips absent manifests", async () => {
  const repo = { name: branchSlug("demo", "release/v2"), parent: "demo", label: "Demo",
    repo: "https://github.com/PotenFYR-Studios/demo", defaultBranch: "release/v2",
    stars: 0, description: "", language: "", topics: [], pushedAt: null };
  const sha = "b".repeat(40);
  const original = globalThis.fetch;
  const calls: string[] = [];
  let missing = false;
  try {
    globalThis.fetch = Object.assign(async (url: RequestInfo | URL) => {
      const file = String(url).split("/").pop()!;
      calls.push(String(url));
      if (missing || file.endsWith(".png")) return new Response(null, {status:404});
      return Response.json(file === "docs.json" ? parse([page]) : {summary:file});
    }, original);
    const result = await projectDocs(repo, "--public", false, sha);
    expect(result.website?.summary).toBe("website.json");
    expect(result.github?.summary).toBe("github.json");
    expect(calls.every(url => url.startsWith(repo.repo.replace("github.com", "raw.githubusercontent.com") + "/" + sha + "/docs/"))).toBe(true);
    missing = true;
    calls.length = 0;
    expect((await projectDocs(repo, "--public", false, sha)).project).toBeUndefined();
    expect(calls).toHaveLength(1);
  } finally { globalThis.fetch = original; }
});

import { expect, test } from "bun:test";
import { createHighlighter } from "shiki";
import Ajv from "ajv";
import { parseProject, projectPage, branchSlug, projectDocs, markdownToSections } from "./project-docs";
import { codeBlock } from "./code";
import { htmlToBlocks } from "./blocks";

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
    { type: "heading", text: "Too deep", level: 6 },
    { type: "bullets", items: [] },
    { type: "quote", text: "" },
  ]) expect(() => parse([{ ...page, blocks: [block] }])).toThrow();
});

test("bullets, quotes and heading levels render as typed blocks", async () => {
  const highlighter = await createHighlighter({ themes: ["github-dark"], langs: [] });
  const project = parse([{
    ...page,
    blocks: [
      { type: "heading", text: "Section", level: 3 },
      { type: "bullets", items: ["One", "<two>"] },
      { type: "quote", text: "First line\nSecond line" },
    ],
  }]);
  const output = projectPage("example", project.pages[0]!, highlighter);
  expect(output.blocks[1]).toEqual({ t: 1, level: 3, id: "section", text: "Section" });
  expect(output.blocks[2]).toEqual({ t: 3, ordered: false, items: [{ html: "One" }, { html: "&lt;two&gt;" }] });
  expect(output.blocks[3]).toEqual({ t: 13, html: "First line<br>Second line" });
  highlighter.dispose();
});

test("markdown files under docs/ convert to schema blocks", () => {
  const result = markdownToSections("# Title\n\nIntro [link](https://example.org).\n\n- alpha\n- beta\n\n> quoted\n\n```ts\nconst x = 1;\n```\n\n| Key | Value |\n| --- | --- |\n| a | b |");
  expect(result.title).toBe("Title");
  expect(result.sections).toContainEqual({ type: "paragraph", text: "Intro link (https://example.org)." });
  expect(result.sections).toContainEqual({ type: "bullets", items: ["alpha", "beta"] });
  expect(result.sections).toContainEqual({ type: "quote", text: "quoted" });
  expect(result.sections).toContainEqual({ type: "code", language: "ts", text: "const x = 1;" });
  expect(result.sections).toContainEqual({ type: "table", columns: ["Key", "Value"], rows: [["a", "b"]] });
});

test("the authoring guide matches the schemas and all examples validate", async () => {
  const usage = await Bun.file(new URL("../USAGE.md", import.meta.url)).text();
  const documents = [...usage.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map(match => JSON.parse(match[1]!));
  expect(documents).toHaveLength(8);
  const ajv = new Ajv();
  const names = ["docs", "website", "github", "catalog"];
  const validators: Record<string, ReturnType<Ajv["compile"]>> = {};
  for (const [i, name] of names.entries()) {
    const schema = await Bun.file(new URL("../public/" + name + ".schema.json", import.meta.url)).json();
    expect(documents[4 + i]).toEqual(schema);
    validators[name] = ajv.compile(schema);
  }
  for (const guide of [documents[0], documents[1]]) {
    expect(validators.docs!(guide)).toBe(true);
    parseProject(JSON.stringify(guide));
  }
  expect(validators.website!(documents[2])).toBe(true);
  expect(validators.github!(documents[3])).toBe(true);
});

test("branch paths are isolated, safe and stable", () => {
  const key = branchSlug("demo", "release/v2");
  expect(key).toMatch(/^demo--ref-[a-f0-9]{12}$/);
  expect(key).toBe(branchSlug("demo", "release/v2"));
  expect(key).not.toBe(branchSlug("demo", "release-v2"));
  for (const block of [
    { type: "architecture", stages: ["only"] },
    { type: "details", title: "missing body" },
    { type: "source", text: "bad file", path: "../private" },
    { type: "source", text: "bad file", path: "https://example.org" },
  ]) expect(() => parse([{ ...page, blocks: [block] }])).toThrow();
});

test("code cards preserve literals, highlight imports and escape unknown code", async () => {
  const hl = await createHighlighter({ themes: ["github-dark"], langs: ["json", "cpp", "typescript"] });
  const raw = '{"id":9007199254740993,"id":1.00,"text":"a,b:c"}';
  const block = codeBlock(hl, raw, "text");
  expect(block.lang).toBe("json");
  expect(block.html.replace(/<[^>]+>/g, "")).toContain('  "id": 9007199254740993,\n  "id": 1.00,');
  expect(codeBlock(hl, "int x;", "C++").lang).toBe("cpp");
  expect(codeBlock(hl, "<script>", "unknown").html).not.toContain("<script>");
  expect(codeBlock(hl, "{broken", "json").html.replace(/<[^>]+>/g, "")).toBe("{broken");
  const imported = htmlToBlocks('<pre><code class="language-typescript">let a = 1</code></pre>', hl);
  expect(imported.blocks[0]).toMatchObject({ t: 4, lang: "typescript" });
  hl.dispose();
});

test("public branch uses one commit for both cards and skips absent manifests", async () => {
  const repo = {
    name: branchSlug("demo", "release/v2"), parent: "demo", label: "Demo",
    repo: "https://github.com/PotenFYR-Studios/demo", defaultBranch: "release/v2",
    stars: 0, description: "", language: "", topics: [], pushedAt: null,
  };
  const sha = "b".repeat(40);
  const original = globalThis.fetch;
  const calls: string[] = [];
  let missing = false;
  try {
    globalThis.fetch = Object.assign(async (url: RequestInfo | URL) => {
      const file = String(url).split("/").pop()!;
      calls.push(String(url));
      if (missing || file.endsWith(".png")) return new Response(null, { status: 404 });
      return Response.json(file === "docs.json" ? parse([page]) : { summary: file });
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

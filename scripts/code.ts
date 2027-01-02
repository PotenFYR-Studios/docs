import { bundledLanguages, type Highlighter } from "shiki";

export function language(label: string) {
  const key = label.trim().toLowerCase().replace(/^lang(?:uage)?-/, "");
  const aliases: Record<string, string> = { "c++": "cpp", "c#": "csharp", "f#": "fsharp", "application/json": "json", "shell-session": "shellscript" };
  const name = Object.hasOwn(aliases, key) ? aliases[key]! : key;
  return Object.hasOwn(bundledLanguages, name) ? name : "text";
}

// Preserve large IDs, duplicate keys, escapes and numeric spelling when indenting.
function indentJson(source: string) {
  let depth = 0;
  const newline = () => "\n" + "  ".repeat(depth);
  return source.replace(/"(?:[^"\\]|\\.)*"|\s+|\{\s*\}|\[\s*\]|[{}\[\],:]/g, token => {
    if (token.startsWith('"')) return token;
    if (token === "{" || token === "[") {
      if (++depth > 80) throw Error("Deep JSON");
      return token + newline();
    }
    if (token === "}" || token === "]") { depth--; return newline() + token; }
    if (token === ",") return "," + newline();
    if (token === ":") return ": ";
    return token.trim().replace(/\s/g, "");
  });
}

export function codeBlock(hl: Highlighter, text: string, label: string) {
  let lang = language(label);
  if ((lang === "json" || lang === "text") && /^\s*[\[{]/.test(text)) {
    try {
      JSON.parse(text);
      text = indentJson(text);
      lang = "json";
    } catch { /* Preserve incomplete examples exactly. */ }
  }
  if (!hl.getLoadedLanguages().includes(lang)) lang = "text";
  return { t: 4 as const, lang, html: hl.codeToHtml(text, { lang, theme: "github-dark" }) };
}

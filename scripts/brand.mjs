// Run locally in a workspace with the public repos checked out side by side.
import sharp from "sharp";
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const hub = fileURLToPath(new URL("../", import.meta.url));
const publicRepos = JSON.parse(readFileSync(join(hub, "src/data/repos.json")));
const targets = {
  authcore: ["src/main/resources/assets/authcore/icon.png"],
  docs: ["public/rog.png"],
  web: ["public/favicon.png"],
  "potenfyr-nest": ["public/favicon.png"],
  ojaj: ["logo.png"],
  echoingdeaths: ["res/ed_transparent.png"],
  statfyr: ["website/public/server.svg", "src/bukkit/resources/statfyr.png"],
  fyrdrop: ["src/client/public/favicon.svg"],
  fyrwall: ["web/public/favicon.png"],
  "hbs-tool": ["dashboard/public/favicon.png", "desktop/ui/icon.png"],
  linkfyr: ["apps/desktop/public/favicon.png", "apps/mobile/public/favicon.png"],
};
for (const [slug, {repo}] of Object.entries(publicRepos)) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(slug)) continue;
  const name = repo.split("/").pop();
  if (!/^[\w.-]+$/.test(name) || /^\.+$/.test(name) || repo !== "https://github.com/PotenFYR-Studios/" + name) throw Error(repo);
  const root = resolve(hub, "..", name);
  const source = join(root, "docs/assets/logo.svg");
  if (!existsSync(source)) continue;
  const raster = size => sharp(source).resize(size,size).ensureAlpha().png().toBuffer();
  const logo = await raster(512);
  for (const file of ["docs/assets/logo.png", ...(targets[slug] ?? [])]) {
    const path = join(root, file);
    mkdirSync(dirname(path), {recursive:true});
    if (file.endsWith(".svg")) copyFileSync(source, path);
    else writeFileSync(path, logo);
  }
  if (slug === "linkfyr") {
    execFileSync(process.execPath, ["scripts/dev/gen-icon.mjs"], {cwd:root});
  }
  if (slug === "hbs-tool") {
    const temp = join(hub, ".vite/hbs-icons");
    const cli = resolve(hub, "../LinkFYR/apps/desktop/node_modules/@tauri-apps/cli/tauri.js");
    execFileSync(process.execPath,[cli,"icon",source,"-o",temp],{stdio:"pipe"});
    for (const file of ["icon.png","32x32.png","128x128.png","icon.ico","icon.icns"]) {
      copyFileSync(join(temp,file),join(root,"desktop/icons",file));
    }
  }
  if (slug === "statfyr" || slug === "authcore") {
    // Both dashboards are single embedded HTML documents with no asset server.
    const file = join(root,slug === "statfyr" ? "src/shared/resources/dashboard/index.html" : "src/main/java/in/potenfyr/authcore/network/WebPanel.java");
    const data = (await raster(64)).toString("base64");
    const page = readFileSync(file,"utf8");
    if (!page.includes("data:image/png;base64,")) throw Error(file);
    writeFileSync(file,page.replace(/data:image\/png;base64,[a-zA-Z0-9+/=]*/g,"data:image/png;base64,"+data));
  }
  console.log(name);
}

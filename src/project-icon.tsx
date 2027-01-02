import * as React from "react";
import type { RepoEntry } from "./data/types";

export function ProjectIcon({ repo }: { repo: RepoEntry }) {
  const [failed, setFailed] = React.useState<string>();
  const style = "grid size-11 shrink-0 place-items-center rounded-xl bg-rog-panel text-base text-rog-frost";
  return repo.logo && failed !== repo.logo
    ? <img className={style + " object-contain"} width="44" height="44" alt="" src={repo.logo} onError={() => setFailed(repo.logo)} />
    : <span aria-hidden className={style}>{repo.label.slice(0, 2).toUpperCase()}</span>;
}

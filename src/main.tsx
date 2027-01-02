/*
 * main.tsx-bootstrap: providers, router, route switch, overlays.
 */
import * as React from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import "./fonts.css";

import { AppProvider } from "./app-store";
import { RouterCtx, useRouter, useRouteParts } from "./router";
import { setNavigator } from "./nav-bus";
import { Navbar, Footer } from "./chrome";
import { Deck, useDeckHotkey } from "./deck";
import { Home } from "./home";
import { ReposIndex, RepoDoc } from "./repos";
import { NotFound } from "./notfound";
import { repoBySlug } from "~/data/types";

function DeckHotkey(): React.ReactElement {
  useDeckHotkey();
  return <></>;
}

function App(): React.ReactElement {
  const router = useRouter();

  React.useEffect(() => {
    setNavigator(router.navigate);
  }, [router.navigate]);

  const parts = router.path.replace(/^\//, "").split("/").filter(Boolean);

  let page: React.ReactElement;
  if (parts.length === 0) page = <Home />;
  else if (parts[0] === "repos") page = <ReposIndex />;
  else if (parts[0] === "repo") page = <RepoDoc />;
  else page = <NotFound />;

  const isRepoDoc = parts[0] === "repo" && repoBySlug(parts[1] ?? "");

  React.useEffect(() => {
    if (!isRepoDoc) document.title = (parts[0] === "repos" ? "Project directory" : parts[0] ? "Page not found" : "Documentation") + " · PotenFYR Docs";
  }, [router.path]);

  return (
    <RouterCtx.Provider value={router}>
      <AppProvider>
        <div className="flex min-h-screen flex-col">
          <DeckHotkey />
          <Navbar />
          <div className="flex-1">
            {page}
          </div>
          <Footer />
        </div>
        <Deck />
      </AppProvider>
    </RouterCtx.Provider>
  );
}

/* re-export for the router file's useRouteParts typing consistency */
export { useRouteParts };

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

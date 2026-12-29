import { StrictMode, Suspense, lazy, useEffect } from "react";
import { dockBootSplash } from "./bootSplash";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Redirect, Route, Router as WouterRouter, Switch } from "wouter";
import App from "./App";
import { setAccountSyncScope } from "./accountSyncStorage";
import { startWaterHighlight } from "./waterHighlight";
import "./index.css";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const queryClient = new QueryClient();
// The owner's private tasting inbox; nothing links to it.
const TasteInbox = lazy(() => import("./TasteInbox"));
// The owner's mineral water editor; nothing links to it either.
const WaterEditor = lazy(() => import("./WaterEditor"));
// The owner's password-only lab of standalone tools; nothing links to it.
const LabPage = lazy(() => import("./LabPage"));
setAccountSyncScope(null);

function RootApp() {
  useEffect(() => {
    const frame = requestAnimationFrame(dockBootSplash);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <Switch>
          <Route path="/" component={App} />
          <Route path="/inbox">
            <Suspense fallback={null}><TasteInbox /></Suspense>
          </Route>
          <Route path="/waters">
            <Suspense fallback={null}><WaterEditor /></Suspense>
          </Route>
          <Route path="/lab">
            <Suspense fallback={null}><LabPage /></Suspense>
          </Route>
          <Route component={() => <Redirect to="/" />} />
        </Switch>
      </QueryClientProvider>
    </WouterRouter>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootApp />
  </StrictMode>,
);

startWaterHighlight();

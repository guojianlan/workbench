import { createRoot } from "react-dom/client";
import { AppLayout } from "./app/layout";
import { AppProviders } from "./app/providers";
import { AppRouter } from "./app/router";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Renderer root container `#root` was not found.");
}

createRoot(container).render(
  <AppProviders>
    <AppLayout>
      <AppRouter />
    </AppLayout>
  </AppProviders>
);

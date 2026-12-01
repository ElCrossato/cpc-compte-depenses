import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "@/components/app-shell";
import { HomePage } from "@/pages/home";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppShell>
      <HomePage />
    </AppShell>
  </StrictMode>,
);

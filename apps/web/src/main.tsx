import "@fontsource-variable/geist";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { queryClient } from "@/lib/query-client";
import { DashboardPage } from "@/pages/DashboardPage";
import "./index.css";

const container = document.getElementById("root");
if (!container) throw new Error("Dashboard mount point is missing.");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>
  </StrictMode>,
);

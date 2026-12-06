import "@fontsource-variable/geist";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DashboardPage } from "./DashboardPage";
import "./index.css";

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

const container = document.getElementById("root");
if (!container) throw new Error("Dashboard mount point is missing.");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <DashboardPage />
    </QueryClientProvider>
  </StrictMode>,
);

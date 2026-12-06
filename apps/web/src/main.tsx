import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DashboardPage } from "./DashboardPage";
import "./index.css";

const container = document.getElementById("root");
if (!container) throw new Error("Dashboard mount point is missing.");

createRoot(container).render(
  <StrictMode>
    <DashboardPage />
  </StrictMode>,
);

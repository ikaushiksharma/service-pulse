import { Activity, Database } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <div className="brand">
          <span>
            <Activity aria-hidden="true" size={21} />
          </span>
          Service Pulse
        </div>
        <div className="topbar-actions">
          <span className="dataset-indicator">
            <Database aria-hidden="true" size={14} />
            Historical dataset
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

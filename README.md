# Service Pulse

Service Pulse is the first page an operations lead opens to review traffic, reliability, latency, and spend across eight services. The supplied dataset covers October 1–30, 2026. The dashboard starts with all 30 days and ranks recent deterioration so the lead can pick a service to investigate.

![Service Pulse showing the 30-day summary, the search alert, and daily trends](docs/dashboard.png)

[View the dark theme](docs/dashboard-dark.png).

## Quick start

Use Node.js 22.13+ on the 22.x line, 24.x, or 26+. Run this from the repository root.

```sh
npm ci && npm start
```

Open [the dashboard](http://127.0.0.1:3000). Nest serves the compiled dashboard and REST API from the same port. There are no application credentials or services to configure. Set `HOST` and `PORT` if you need to change the default address.

### Vercel deployment

- **API** — Use the NestJS framework preset with `apps/api` as the root directory. Enable **Include source files outside of the Root Directory** so Vercel can access the shared contracts and dataset. Use `npm exec -- turbo run build --filter=@service-pulse/api` as the build command so Turbo builds the contracts first. Check the deployment at `https://service-pulse-api.vercel.app/api/metadata`.
- **Web** — Use the Vite preset with `apps/web` as the root directory and `dist` as the output directory. Set `VITE_API_ORIGIN=https://service-pulse-api.vercel.app` in the web project's production environment and redeploy. Vite embeds this value at build time and appends the API routes to it at runtime. If the variable is unset, the frontend requests `/api` on its own origin. The read-only API allows cross-origin GET requests.

For development, run `npm run dev` and open [Vite](http://localhost:5173). Vite proxies `/api` to Nest on port 3001. The API rebuilds and restarts when its source changes.

## Morning review

- Start with request volume, traffic-weighted error rate, and valid usage cost.
- Review the highest-priority alert and its two comparison windows. **Investigate** narrows the charts, cards, and table to that service. The alert includes the latest daily reading when available.
- Combine service, inclusive date bounds from the calendar pickers, and case-insensitive service or region search. The 7-, 14-, and 30-day presets end on the dataset’s most recent date.
- Share the dashboard URL to restore `service`, `from`, `to`, and `search` on another browser. Back and Forward restore prior selections. Defaults stay out of the URL, and consecutive search keystrokes share one history entry.
- Use the theme switch in the header to choose light or dark. Service Pulse follows your system appearance until you choose a mode, then saves that choice in your browser.
- Compare daily error rates and per-service daily p95, sort the service table, or expand **Data quality** for the whole-source audit. Missing values appear as gaps in the chart and as unavailable values in the table.

## Architecture and API

| Workspace | Responsibility |
| --- | --- |
| `apps/api` | NestJS with the Express adapter. Loads the JSON once, validates with Zod, cleans and groups observations, and calculates dashboard responses. |
| `apps/web` | Vite, React, Tailwind CSS, shadcn/ui source components, Lucide, and Recharts. Keeps filter and chart controls mounted, caches API responses with TanStack Query, and renders dashboard states. |
| `packages/contracts` | Shared API types, date arithmetic, service identifiers, and filter limits. |

Turborepo builds the shared workspace before its consumers and coordinates builds and checks. The React app separates route composition in `pages/` from reusable UI, hooks, configuration and query options in `lib/`, frontend types, and pure utilities. The URL owns filter state. TanStack Query keys responses by the applied service, search, and dates. Results stay fresh for ten minutes, and unused entries expire after thirty. Search waits 220 ms after the last edit, obsolete requests are canceled, and slow updates show skeletons inside the KPI values. The current charts and table stay mounted with the previous results until the new response arrives.

In NestJS, the `usage/` module loads and normalizes the fixture once and exports the dataset provider. The `dashboard/` module validates incoming filters in a query pipe and computes results with pure analytics functions. Bootstrap and runtime configuration sit outside both modules.

The application has two endpoints.

- `GET /api/metadata` returns normalized service names and dataset date bounds.
- `GET /api/dashboard?service=search&from=2026-10-24&to=2026-10-30` returns the applied filters, KPIs, trends, service summaries, insights, comparison windows, and the whole-source quality report. The optional `search` parameter matches a service or region substring. Invalid dates, reversed ranges, repeated parameters, and unknown services return HTTP 400. A valid query with no matches returns HTTP 200 with empty collections and unavailable rates and cost.

## Metric definitions

| Metric | Calculation |
| --- | --- |
| Error rate | 100 × total errors ÷ total requests. Zero request volume produces an unavailable rate. |
| Requests | Sum of valid request counts. The KPI uses compact notation and exposes the exact count in its tooltip. |
| Usage cost | Sum of known gross usage cost, in integer cents. Rows with excluded cost still contribute their valid traffic and latency measurements. |
| Daily and median p95 | Charts show each service-region’s reported daily p95. The service table uses the median of those day-level values, excluding missing observations. A combined fleet percentile would require underlying latency distributions. |

The full scope yields **44,133,921 requests**, **167,073 errors**, a **0.3785592%** weighted error rate, and **$16,616.27** in known gross usage cost.

## Data quality

The repository preserves the supplied [service-usage.json](data/service-usage.json) byte for byte. A record’s identity is its date, normalized service, and normalized region. Invalid IDs, calendar dates, and request/error counts invalidate the row. An unusable latency or cost value invalidates only that field.

| Source finding | Handling |
| --- | --- |
| Identical payments-api row on October 12 | Count one observation and record the removed source row. |
| payments-api and Payments-API conflict on October 19 | Trim and lowercase identifiers, then quarantine both conflicting rows. Report payments-api and web-gateway as missing that day. The intended identity of the anomalous row remains unverified. |
| Missing p95 on October 5 for media-resize and October 15 for auth-api | Retain the observations and leave those latency measurements unavailable. |
| Search cost of −$130.28 on October 9 | Exclude it from gross usage cost. The source supplies no evidence that classifies it as a credit or a correction. |
| October 25–26 source ordering | Sort by calendar date before building trends. |

The audit reconciles 241 input rows to 238 usable rows and reports two missing usable service-days. For this fixture, each observed service-region is expected every day between the dataset bounds. That schedule assumption would need revisiting if services were added or retired mid-period.

## Insight logic

Compare the seven calendar days ending on the selected end date, capped at the dataset maximum, against the preceding seven calendar days. The current week must fit in the selected range. Its baseline may precede the range so the 7-day preset can still explain what changed. Only the comparison uses that lookback. Cards, charts, and table aggregates use the selected dates.

- **Reliability** requires both a 50% relative increase and a 0.20 percentage-point increase in weighted error rate. A zero baseline uses the absolute threshold and leaves relative change unavailable.
- **Latency** requires a 30% relative increase in median daily p95. A zero latency baseline leaves the relative change unavailable.
- Each metric requires five usable daily measurements in each window. Positive request volume is required for a usable error-rate day. A warning can fire from the other metric if one metric has insufficient coverage.
- Both rules firing is critical. Rank by severity, then by error-rate increase in percentage points and relative latency increase. If both metrics have sufficient data, symmetric decrease thresholds can mark a service improving. An increase that crosses a threshold takes priority.

With the supplied data, search is critical. From October 17–23 to October 24–30 its weighted error rate went from **0.84% to 2.70%**, and its median daily p95 went from **264 ms to 1,102 ms**. The suggested investigation is a starting point. The dataset contains no deploy, dependency, or saturation signals.

## Verification

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Vitest covers cleanup and fixture counts, weighted aggregation, zero denominators, filter intersections, chart gaps, alert thresholds and coverage, and HTTP response semantics through the Nest adapter.

Run the browser regressions against the production build.

```sh
npx playwright install chromium
npm run test:browser
```

Playwright checks DOM continuity during delayed requests, cache reuse, request cancellation, search debouncing, error recovery, keyboard-operated dropdowns and calendars, timezone-safe date filtering, filter links and browser history, persisted theme preferences, and layout at 390 px. The screenshot was taken from the running app.

## Codex use and next improvement

Codex inspected the fixture and drafted an implementation plan. An Astra planning review challenged how date presets should interact with alert baselines. During implementation, Codex validated key totals independently of the application, added regression tests, and exercised the production bundle against the HTTP adapter. The frontend review used the Vercel React guidelines to move requests into a shared cache, memoize expensive result panels, and keep Recharts in a separate chunk.

The next improvement would be service-specific SLOs and historical baselines. The current fixed thresholds are easy to audit, but the same change can carry different operational risk for a gateway and a batch-reporting service.

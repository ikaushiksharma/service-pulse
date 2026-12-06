import type {
  DashboardResponse,
  ServiceIdentity,
} from "@service-pulse/contracts";
import { useId, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/input";
import { latency, longDate, rate, shortCount, shortDate } from "@/lib/format";

const colors = [
  "#3268d4",
  "#a44825",
  "#137d68",
  "#8751a0",
  "#aa6a0f",
  "#007f9e",
  "#b34468",
  "#536780",
];
const comparisonColor = "#ba5029";
const idOf = ({ service, region }: ServiceIdentity) => `${service}/${region}`;

interface Series {
  name: string;
  key: string;
  color: string;
  dashed?: boolean;
}

type Point = { date: string; values: Record<string, number | null> };

function TrendChart({
  data,
  series,
  unit,
}: {
  data: Point[];
  series: Series[];
  unit: "%" | "ms";
}) {
  const formatted = unit === "%" ? rate : latency;
  if (
    !series.some((line) => data.some((point) => point.values[line.key] != null))
  ) {
    return (
      <div className="chart-empty">
        No {unit === "%" ? "error-rate" : "latency"} measurements for this
        selection.
      </div>
    );
  }
  return (
    <div className="plot">
      <ResponsiveContainer width="100%" height={185} minWidth={0}>
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          accessibilityLayer
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            minTickGap={25}
            tickMargin={10}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
          />
          <YAxis
            domain={[0, "auto"]}
            tickCount={5}
            width={unit === "%" ? 44 : 56}
            tickMargin={8}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
            tickFormatter={(value: number) =>
              unit === "%" ? `${value}%` : `${shortCount(value)} ms`
            }
          />
          <Tooltip
            labelFormatter={(value) =>
              typeof value === "string" ? longDate(value) : ""
            }
            formatter={(value) =>
              typeof value === "number" ? formatted(value) : "Unavailable"
            }
            contentStyle={{
              borderColor: "var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          {series.map((line) => {
            const hasIsolatedPoints = data.some(
              (point, index) =>
                point.values[line.key] != null &&
                data[index - 1]?.values[line.key] == null &&
                data[index + 1]?.values[line.key] == null,
            );
            return (
              <Line
                key={line.key}
                name={line.name}
                dataKey={(row: Point) => row.values[line.key] ?? null}
                type="linear"
                stroke={line.color}
                strokeWidth={2}
                strokeDasharray={line.dashed ? "5 4" : undefined}
                connectNulls={false}
                dot={hasIsolatedPoints ? { r: 3 } : false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="chart-legend" aria-label="Chart series">
      {series.map((line) => (
        <li key={line.key}>
          <span
            aria-hidden="true"
            className={line.dashed ? "legend-line dashed" : "legend-line"}
            style={{ color: line.color }}
          />
          {line.name}
        </li>
      ))}
    </ul>
  );
}

export default function TrendCharts({ data }: { data: DashboardResponse }) {
  const comparisonId = useId();
  const latencyId = useId();
  const [errorChoice, setErrorChoice] = useState<string | null>(null);
  const [latencyChoice, setLatencyChoice] = useState("");
  const { services, insights, trends } = data;
  const repeated = new Set(
    services
      .filter((row, _, all) =>
        all.some(
          (other) =>
            other.service === row.service && other.region !== row.region,
        ),
      )
      .map((row) => row.service),
  );
  const available = [...services]
    .sort((a, b) => idOf(a).localeCompare(idOf(b)))
    .map((row, index) => ({
      key: idOf(row),
      name: repeated.has(row.service)
        ? `${row.service} / ${row.region}`
        : row.service,
      color: colors[index % colors.length],
    }));
  const suggested = insights[0] ? idOf(insights[0]) : "";
  const comparison =
    errorChoice !== null &&
    (errorChoice === "" || available.some(({ key }) => key === errorChoice))
      ? errorChoice
      : suggested;
  const latencyFilter = available.some(({ key }) => key === latencyChoice)
    ? latencyChoice
    : "";
  const fleetName =
    available.length === 1 ? available[0].name : "Selected services";
  const comparisonName = available.find(({ key }) => key === comparison)?.name;
  const errorSeries = [{ name: fleetName, key: "overall", color: colors[0] }];
  const errorLines: Series[] =
    available.length > 1 && comparisonName
      ? [
          ...errorSeries,
          {
            name: comparisonName,
            key: comparison,
            color: comparisonColor,
            dashed: true,
          },
        ]
      : errorSeries;
  const latencyLines = latencyFilter
    ? available.filter(({ key }) => key === latencyFilter)
    : available;
  const errors = trends.map((day) => ({
    date: day.date,
    values: {
      ...Object.fromEntries(
        day.services.map((row) => [idOf(row), row.errorRate]),
      ),
      overall: day.errorRate,
    },
  }));
  const latencies = trends.map((day) => ({
    date: day.date,
    values: Object.fromEntries(
      day.services.map((row) => [idOf(row), row.p95Ms]),
    ),
  }));

  return (
    <section aria-labelledby="trends-heading" className="dashboard-section">
      <div className="section-heading">
        <h2 id="trends-heading">Daily trends</h2>
      </div>
      <div className="charts-grid">
        <Card className="chart-card" aria-label="Daily error rate chart">
          <CardHeader className="chart-header">
            <div>
              <CardTitle>Daily error rate</CardTitle>
              <CardDescription>Weighted by requests</CardDescription>
            </div>
            {available.length > 1 && (
              <div className="chart-choice">
                <label className="sr-only" htmlFor={comparisonId}>
                  Compare error rate with
                </label>
                <NativeSelect
                  id={comparisonId}
                  value={comparison}
                  onChange={(event) => setErrorChoice(event.target.value)}
                >
                  <option value="">Compare service</option>
                  {available.map(({ key, name }) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </CardHeader>
          <TrendChart data={errors} series={errorLines} unit="%" />
          <Legend series={errorLines} />
        </Card>
        <Card className="chart-card" aria-label="Daily p95 latency chart">
          <CardHeader className="chart-header">
            <div>
              <CardTitle>Daily p95 latency</CardTitle>
              <CardDescription>Per service and region</CardDescription>
            </div>
            {available.length > 1 && (
              <div className="chart-choice">
                <label className="sr-only" htmlFor={latencyId}>
                  Show latency for
                </label>
                <NativeSelect
                  id={latencyId}
                  value={latencyFilter}
                  onChange={(event) => setLatencyChoice(event.target.value)}
                >
                  <option value="">All series</option>
                  {available.map(({ key, name }) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </CardHeader>
          <TrendChart data={latencies} series={latencyLines} unit="ms" />
          <Legend series={latencyLines} />
        </Card>
      </div>
    </section>
  );
}

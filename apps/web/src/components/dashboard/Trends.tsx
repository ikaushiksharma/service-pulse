import type {
  DashboardResponse,
  ServiceIdentity,
} from "@service-pulse/contracts";
import { memo, useId, useMemo, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { latency, longDate, rate, count, shortDate } from "@/lib/format";

const colors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];
const comparisonColor = "var(--chart-comparison)";
const fleetColor = "var(--chart-fleet)";
const idOf = ({ service, region }: ServiceIdentity) => `${service}/${region}`;

interface Series {
  name: string;
  key: string;
  color: string;
  dashed?: boolean;
}

type Point = { date: string; values: Record<string, number | null> };

const TrendChart = memo(function TrendChart({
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
      <ResponsiveContainer width="100%" height={215} minWidth={0}>
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          accessibilityLayer
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="3 5"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            minTickGap={23}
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
              unit === "%" ? `${value}%` : count(value)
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
              borderRadius: 9,
              background: "var(--card)",
              color: "var(--card-foreground)",
              boxShadow: "0 4px 16px var(--shadow-soft)",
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
});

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

function SeriesSelect({
  id,
  label,
  value,
  options,
  defaultLabel,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Series[];
  defaultLabel: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="chart-choice">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Select
        disabled={options.length < 2}
        value={value || "all"}
        onValueChange={(key) => onChange(key === "all" ? "" : key)}
      >
        <SelectTrigger id={id} size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          <SelectGroup>
            <SelectItem value="all">{defaultLabel}</SelectItem>
            {options.map(({ key, name }) => (
              <SelectItem key={key} value={key}>
                {name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

export default function TrendCharts({ data }: { data: DashboardResponse }) {
  const comparisonId = useId();
  const latencyId = useId();
  const [errorChoice, setErrorChoice] = useState<string | null>(null);
  const [latencyChoice, setLatencyChoice] = useState("");
  const { services, insights, trends } = data;
  const available = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { service } of services)
      counts.set(service, (counts.get(service) ?? 0) + 1);
    return services
      .toSorted((a, b) => idOf(a).localeCompare(idOf(b)))
      .map((row, index) => ({
        key: idOf(row),
        name:
          (counts.get(row.service) ?? 0) > 1
            ? `${row.service} / ${row.region}`
            : row.service,
        color: colors[index % colors.length],
      }));
  }, [services]);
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
  const errorLines = useMemo(() => {
    const fleet: Series = {
      name: fleetName,
      key: "overall",
      color: fleetColor,
    };
    return available.length > 1 && comparisonName
      ? [
          fleet,
          {
            name: comparisonName,
            key: comparison,
            color: comparisonColor,
            dashed: true,
          },
        ]
      : [fleet];
  }, [available.length, comparison, comparisonName, fleetName]);
  const latencyLines = useMemo(
    () =>
      latencyFilter
        ? available.filter(({ key }) => key === latencyFilter)
        : available,
    [available, latencyFilter],
  );
  const errors = useMemo(
    () =>
      trends.map((day) => ({
        date: day.date,
        values: {
          ...Object.fromEntries(
            day.services.map((row) => [idOf(row), row.errorRate]),
          ),
          overall: day.errorRate,
        },
      })),
    [trends],
  );
  const latencies = useMemo(
    () =>
      trends.map((day) => ({
        date: day.date,
        values: Object.fromEntries(
          day.services.map((row) => [idOf(row), row.p95Ms]),
        ),
      })),
    [trends],
  );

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
              <CardDescription>Failures as a share of requests</CardDescription>
            </div>
            <SeriesSelect
              id={comparisonId}
              label="Compare error rate with"
              value={comparison}
              options={available}
              defaultLabel="Overall only"
              onChange={setErrorChoice}
            />
          </CardHeader>
          <TrendChart data={errors} series={errorLines} unit="%" />
          <Legend series={errorLines} />
        </Card>
        <Card className="chart-card" aria-label="Daily p95 latency chart">
          <CardHeader className="chart-header">
            <div>
              <CardTitle>Daily p95 latency</CardTitle>
              <CardDescription>
                Milliseconds by service and region
              </CardDescription>
            </div>
            <SeriesSelect
              id={latencyId}
              label="Show latency for"
              value={latencyFilter}
              options={available}
              defaultLabel="All series"
              onChange={setLatencyChoice}
            />
          </CardHeader>
          <TrendChart data={latencies} series={latencyLines} unit="ms" />
          <Legend series={latencyLines} />
        </Card>
      </div>
    </section>
  );
}

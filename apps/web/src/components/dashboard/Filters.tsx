import {
  type Filters,
  type Metadata,
  shiftDate,
} from "@service-pulse/contracts";
import { RotateCcw, Search } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";

const presets = [7, 14, 30];
export const serviceSelectId = "service-filter";

export function presetStart({ dateRange }: Metadata, days: number) {
  const start = shiftDate(dateRange.max, 1 - days);
  return start > dateRange.min ? start : dateRange.min;
}

export function DashboardFilters({
  filters,
  metadata,
  invalid,
  onChange,
  onReset,
}: {
  filters: Filters;
  metadata: Metadata;
  invalid: string | null;
  onChange: (changes: Partial<Filters>) => void;
  onReset: () => void;
}) {
  const id = useId();
  return (
    <section aria-label="Dashboard filters" className="filter-panel">
      <div className="filter-fields">
        <div className="field">
          <label htmlFor={serviceSelectId}>Service</label>
          <NativeSelect
            id={serviceSelectId}
            value={filters.service}
            onChange={(event) => onChange({ service: event.target.value })}
          >
            <option value="">All services</option>
            {metadata.services.map((service) => (
              <option key={service}>{service}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="field">
          <label htmlFor={`${id}-from`}>Start date</label>
          <Input
            id={`${id}-from`}
            type="date"
            aria-invalid={!!invalid}
            aria-describedby={invalid ? `${id}-invalid` : undefined}
            value={filters.from}
            onChange={(event) => onChange({ from: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-to`}>End date</label>
          <Input
            id={`${id}-to`}
            type="date"
            aria-invalid={!!invalid}
            aria-describedby={invalid ? `${id}-invalid` : undefined}
            value={filters.to}
            onChange={(event) => onChange({ to: event.target.value })}
          />
        </div>
        <div className="field filter-search">
          <label htmlFor={`${id}-search`}>Search</label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
            />
            <Input
              id={`${id}-search`}
              type="search"
              maxLength={100}
              className="pl-9"
              placeholder="Service or region"
              value={filters.search}
              onChange={(event) => onChange({ search: event.target.value })}
            />
          </div>
        </div>
      </div>
      <div className="filter-actions">
        <fieldset className="preset-group">
          <legend className="sr-only">Date presets</legend>
          {presets.map((days) => {
            const from = presetStart(metadata, days);
            const to = metadata.dateRange.max;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={filters.from === from && filters.to === to}
                onClick={() => onChange({ from, to })}
              >
                {days} days
              </button>
            );
          })}
        </fieldset>
        <Button variant="ghost" className="reset-button" onClick={onReset}>
          <RotateCcw aria-hidden="true" data-icon="inline-start" /> Reset
        </Button>
      </div>
      {invalid && (
        <p role="alert" className="filter-error" id={`${id}-invalid`}>
          {invalid}
        </p>
      )}
    </section>
  );
}

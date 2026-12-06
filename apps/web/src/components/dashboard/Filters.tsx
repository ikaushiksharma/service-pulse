import {
  type Filters,
  type Metadata,
  shiftDate,
} from "@service-pulse/contracts";
import { RotateCcw, Search } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const presets = [7, 14, 30] as const;
const ALL = "/";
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
  const to = metadata.dateRange.max;
  const preset =
    filters.to === to
      ? presets.findLast((days) => filters.from === presetStart(metadata, days))
      : undefined;

  return (
    <section aria-label="Dashboard filters" className="filter-panel">
      <FieldGroup className="filter-fields">
        <Field className="filter-field">
          <FieldLabel htmlFor={serviceSelectId}>Service</FieldLabel>
          <Select
            value={filters.service || ALL}
            onValueChange={(service) =>
              onChange({ service: service === ALL ? "" : service })
            }
          >
            <SelectTrigger id={serviceSelectId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectGroup>
                <SelectItem value={ALL}>All services</SelectItem>
                {metadata.services.map((service) => (
                  <SelectItem key={service} value={service}>
                    {service}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field className="filter-field">
          <FieldLabel htmlFor={`${id}-search`}>Search</FieldLabel>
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
              placeholder="Name or region"
              value={filters.search}
              onChange={(event) => onChange({ search: event.target.value })}
            />
          </div>
        </Field>
        <Field className="filter-field" data-invalid={!!invalid}>
          <FieldLabel htmlFor={`${id}-from`}>Start date</FieldLabel>
          <DatePicker
            id={`${id}-from`}
            label="Start date"
            invalid={!!invalid}
            errorId={invalid ? `${id}-invalid` : undefined}
            value={filters.from}
            onChange={(from) => onChange({ from })}
          />
        </Field>
        <Field className="filter-field" data-invalid={!!invalid}>
          <FieldLabel htmlFor={`${id}-to`}>End date</FieldLabel>
          <DatePicker
            id={`${id}-to`}
            label="End date"
            invalid={!!invalid}
            errorId={invalid ? `${id}-invalid` : undefined}
            value={filters.to}
            onChange={(to) => onChange({ to })}
          />
        </Field>
      </FieldGroup>
      <div className="filter-actions">
        <ToggleGroup
          className="preset-group"
          type="single"
          aria-label="Date presets"
          value={preset?.toString() ?? ""}
          onValueChange={(days) => {
            if (days)
              onChange({ from: presetStart(metadata, Number(days)), to });
          }}
        >
          {presets.map((days) => (
            <ToggleGroupItem key={days} value={String(days)}>
              {days} days
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button variant="ghost" className="reset-button" onClick={onReset}>
          <RotateCcw aria-hidden="true" data-icon="inline-start" /> Reset
        </Button>
      </div>
      {invalid ? (
        <p role="alert" className="filter-error" id={`${id}-invalid`}>
          {invalid}
        </p>
      ) : null}
    </section>
  );
}

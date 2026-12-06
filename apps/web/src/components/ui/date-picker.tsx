import { formatISO } from "date-fns/formatISO";
import { parseISO } from "date-fns/parseISO";
import { CalendarDays } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { longDate } from "@/utils/format";

const loadCalendar = () =>
  import("@/components/ui/calendar").then(({ Calendar }) => ({
    default: Calendar,
  }));
const Calendar = lazy(loadCalendar);

function preloadCalendar() {
  void loadCalendar().catch(() => undefined);
}

export function DatePicker({
  id,
  label,
  value,
  invalid,
  errorId,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  invalid?: boolean;
  errorId?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseISO(value);
  const valueId = `${id}-value`;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          data-slot="date-picker-trigger"
          variant="outline"
          className="w-full justify-start gap-2 font-normal"
          onFocus={preloadCalendar}
          onPointerEnter={preloadCalendar}
          aria-invalid={invalid}
          aria-describedby={errorId ? `${valueId} ${errorId}` : valueId}
        >
          <CalendarDays
            aria-hidden="true"
            data-icon="inline-start"
            className="text-muted-foreground"
          />
          <span id={valueId} className="truncate">
            {longDate(value)}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={`${label} calendar`}
        className="w-auto p-0"
        collisionPadding={8}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Suspense
          fallback={
            <div className="p-3" role="status">
              <span className="sr-only">Loading calendar…</span>
              <Skeleton className="h-64 w-56" />
            </div>
          }
        >
          <Calendar
            mode="single"
            required
            selected={selected}
            defaultMonth={selected}
            autoFocus
            onSelect={(date) => {
              onChange(formatISO(date, { representation: "date" }));
              setOpen(false);
            }}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}

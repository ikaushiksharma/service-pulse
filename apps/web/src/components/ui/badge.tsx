import type { ComponentProps } from "react";
import { cn } from "@/utils/classes";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        className,
      )}
      {...props}
    />
  );
}

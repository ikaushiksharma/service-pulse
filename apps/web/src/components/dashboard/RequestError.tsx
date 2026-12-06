import { CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RequestError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="feedback-panel feedback-error" role="alert">
      <CircleAlert aria-hidden="true" size={22} />
      <div>
        <h2>Unable to update dashboard</h2>
        <p>{message}</p>
      </div>
      <Button variant="outline" onClick={retry}>
        <RotateCcw aria-hidden="true" data-icon="inline-start" /> Try again
      </Button>
    </div>
  );
}

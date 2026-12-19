import { useEffect } from "react";

/**
 * Closes a dialog on Escape while it is open. Radix only hands Escape to the topmost popup,
 * so a hover preview opened behind a dialog would otherwise swallow the first key press.
 */
export function useEscapeClose(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);
}

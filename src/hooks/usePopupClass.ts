import { useDragon } from "@/hooks/useDragon";

/** Class names that make a Radix popup transparent so the Draco frame is the only surface. */
export function usePopupClass(): string {
  return useDragon() ? "motion-popup border-0 bg-transparent p-0 shadow-none" : "motion-popup";
}

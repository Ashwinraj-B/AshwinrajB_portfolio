import { useEffect, useState } from "react";

import { useTheme } from "@/hooks/useTheme";

/**
 * True when the Dragon theme is active. Resolves only after mount so the server
 * render and the first client render agree (the theme is read from the DOM on the
 * client, but the server always renders the default theme).
 */
export function useDragon(): boolean {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && theme === "dragon";
}

import { useEffect, useState } from "react";
import { ChevronDown, Flame, Moon, Sun } from "lucide-react";

import { useTheme } from "@/hooks/useTheme";
import { DEFAULT_THEME, THEMES, type ThemeId } from "@/lib/theme";

const THEME_ICONS: Record<ThemeId, typeof Sun> = {
  dark: Moon,
  light: Sun,
  dragon: Flame,
};

export function ThemeSwitcher() {
  const { theme: activeTheme, setTheme } = useTheme();
  // Keep server and first client render identical; use the saved theme after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const theme = mounted ? activeTheme : DEFAULT_THEME;
  const ActiveIcon = THEME_ICONS[theme];

  return (
    <label className="relative inline-flex shrink-0 items-center">
      <span className="sr-only">Change theme</span>
      <ActiveIcon
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 z-10 h-4 w-4 text-muted-foreground"
      />
      <select
        aria-label="Change theme"
        title="Change theme"
        value={theme}
        onChange={(event) => setTheme(event.currentTarget.value as ThemeId)}
        className="h-8 w-10 cursor-pointer appearance-none rounded-md border-0 bg-transparent py-1 pl-8 pr-0 text-transparent outline-none transition-colors hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring sm:w-28 sm:pl-9 sm:pr-7 sm:text-xs sm:text-muted-foreground"
      >
        {THEMES.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted-foreground"
      />
    </label>
  );
}

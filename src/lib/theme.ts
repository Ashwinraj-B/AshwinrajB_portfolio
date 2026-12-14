export const THEME_STORAGE_KEY = "portfolio-theme";

export type ThemeId = "dark" | "light" | "dragon";

export const DEFAULT_THEME: ThemeId = "dragon";

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  description: string;
}

export const THEMES: ThemeMeta[] = [
  {
    id: "dark",
    label: "Dark",
    description: "Violet satin, low-light look.",
  },
  {
    id: "light",
    label: "Light",
    description: "The default. Molten gold, bright and warm.",
  },
  {
    id: "dragon",
    label: "Dragon",
    description: "Crimson ember with Draco dragon frames & buttons.",
  },
];

export const THEME_IDS: ThemeId[] = THEMES.map((t) => t.id);

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return !!value && (THEME_IDS as string[]).includes(value);
}

/**
 * Inline script injected into <head> so the correct theme attribute is set
 * before first paint/hydration. Prevents a flash of the wrong theme.
 */
export const themeInitScript = `
(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var valid = ${JSON.stringify(THEME_IDS)};
    var stored = localStorage.getItem(key);
    // The previous default was Light; migrate that default to Dragon once while
    // preserving users who had explicitly chosen Dark or Dragon.
    var migrationKey = "portfolio-theme-default-dragon-v1";
    var migrated = localStorage.getItem(migrationKey) === "1";
    var theme = valid.indexOf(stored) !== -1 ? stored : ${JSON.stringify(DEFAULT_THEME)};
    if (!migrated) {
      if (stored === "light") theme = ${JSON.stringify(DEFAULT_THEME)};
      localStorage.setItem(migrationKey, "1");
    }
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", ${JSON.stringify(DEFAULT_THEME)});
  }
})();
`;
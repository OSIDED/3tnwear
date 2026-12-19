import { useEffect } from "react";
import { useTheme, useSettings } from "../../hooks/useData.js";
import { useThemeStore } from "../../store/themeStore.js";

export const FONT_CHOICES = [
  "Poppins",
  "Montserrat",
  "Playfair Display",
  "Cormorant Garamond",
  "Jost",
  "DM Sans",
];

function loadFont(name) {
  const id = `gf-${name.replace(/\s/g, "-")}`;
  if (document.getElementById(id)) return;
  const l = document.createElement("link");
  l.id = id;
  l.rel = "stylesheet";
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, "+")}:wght@300;400;500;600;700;800&display=swap`;
  document.head.appendChild(l);
}

// Applies theme_settings rows to :root so the admin Theme editor changes the live site.
export default function ThemeLoader() {
  const { data } = useTheme();
  const apply = useThemeStore((s) => s.applyTokens);
  const { data: settings } = useSettings();
  const favicon = settings?.brand?.favicon;

  // Admin-uploaded favicon replaces the default tab icon.
  useEffect(() => {
    if (!favicon) return;
    let l = document.querySelector('link[rel="icon"]');
    if (!l) {
      l = document.createElement("link");
      l.rel = "icon";
      document.head.appendChild(l);
    }
    l.href = favicon;
  }, [favicon]);

  useEffect(() => {
    if (!data || !Object.keys(data).length) return;
    const t = { ...data };
    ["--font-display", "--font-body"].forEach((k) => {
      if (t[k]) {
        loadFont(t[k]);
        t[k] = `"${t[k]}"`;
      }
    });
    apply(t);
  }, [data, apply]);
  return null;
}

/** @type {import('tailwindcss').Config} */
// Every color points at a CSS variable (see src/styles/index.css),
// so the admin Theme editor can change them live without a rebuild.
//
// Plain `var(--x)` colors cannot take Tailwind opacity modifiers (border-navy-800/15,
// text-navy-800/70, bg-navy-900/60 ...). `token()` returns a function color: with no
// opacity it is the variable itself, with an opacity it is mixed with transparent
// using CSS color-mix, so hex values saved by the admin keep working.
const token =
  (name) =>
  ({ opacityValue }) => {
    if (opacityValue === undefined) return `var(${name})`;
    const n = Number(opacityValue);
    const pct = Number.isNaN(n)
      ? `calc(${opacityValue} * 100%)`
      : `${Math.round(n * 10000) / 100}%`;
    return `color-mix(in srgb, var(${name}) ${pct}, transparent)`;
  };

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: token("--brand-blue"),
          gold: token("--brand-gold"),
        },
        navy: {
          700: token("--navy-700"),
          800: token("--navy-800"),
          900: token("--navy-900"),
        },
        offwhite: token("--offwhite"),
        muted: token("--muted"),
      },
      fontFamily: {
        display: ["var(--font-display)", "Poppins", "Montserrat", "sans-serif"],
        body: ["var(--font-body)", "Poppins", "sans-serif"],
      },
      borderRadius: {
        card: "var(--radius-card)",
        pill: "9999px",
      },
      letterSpacing: {
        eyebrow: "0.28em",
      },
      transitionTimingFunction: {
        luxe: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

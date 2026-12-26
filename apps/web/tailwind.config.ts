import type { Config } from "tailwindcss";

/**
 * Helper to bind Tailwind color tokens to space-separated RGB CSS variables
 * so opacity modifiers (e.g. bg-primary/10, border-outline-variant/25) work natively.
 */
const withOpacity = (variableName: string) =>
  `rgb(var(${variableName}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/contexts/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand & Accent — Primary (Institutional Indigo)
        primary: withOpacity("--color-primary-rgb"),
        "on-primary": withOpacity("--color-on-primary-rgb"),
        "primary-hover": withOpacity("--color-primary-hover-rgb"),
        "primary-container": withOpacity("--color-primary-container-rgb"),
        "on-primary-container": withOpacity("--color-on-primary-container-rgb"),
        "primary-fixed": withOpacity("--color-primary-fixed-rgb"),
        "primary-fixed-dim": withOpacity("--color-primary-fixed-dim-rgb"),
        "on-primary-fixed": withOpacity("--color-on-primary-fixed-rgb"),
        "on-primary-fixed-variant": withOpacity(
          "--color-on-primary-fixed-variant-rgb"
        ),
        "inverse-primary": withOpacity("--color-inverse-primary-rgb"),

        // Brand & Accent — Secondary (Vibrant Amber-Orange)
        secondary: withOpacity("--color-secondary-rgb"),
        "on-secondary": withOpacity("--color-on-secondary-rgb"),
        "secondary-container": withOpacity("--color-secondary-container-rgb"),
        "on-secondary-container": withOpacity(
          "--color-on-secondary-container-rgb"
        ),
        "secondary-fixed": withOpacity("--color-secondary-fixed-rgb"),
        "secondary-fixed-dim": withOpacity("--color-secondary-fixed-dim-rgb"),
        "on-secondary-fixed": withOpacity("--color-on-secondary-fixed-rgb"),
        "on-secondary-fixed-variant": withOpacity(
          "--color-on-secondary-fixed-variant-rgb"
        ),

        // Brand & Accent — Tertiary (Warm Ochre / Gold)
        tertiary: withOpacity("--color-tertiary-rgb"),
        "on-tertiary": withOpacity("--color-on-tertiary-rgb"),
        "tertiary-container": withOpacity("--color-tertiary-container-rgb"),
        "on-tertiary-container": withOpacity(
          "--color-on-tertiary-container-rgb"
        ),
        "tertiary-fixed": withOpacity("--color-tertiary-fixed-rgb"),
        "tertiary-fixed-dim": withOpacity("--color-tertiary-fixed-dim-rgb"),
        "on-tertiary-fixed": withOpacity("--color-on-tertiary-fixed-rgb"),
        "on-tertiary-fixed-variant": withOpacity(
          "--color-on-tertiary-fixed-variant-rgb"
        ),

        // Surface Hierarchy (The Academic Curator Tonal Layering)
        background: withOpacity("--color-background-rgb"),
        "on-background": withOpacity("--color-on-background-rgb"),
        surface: withOpacity("--color-surface-rgb"),
        "surface-bright": withOpacity("--color-surface-bright-rgb"),
        "surface-dim": withOpacity("--color-surface-dim-rgb"),
        "surface-variant": withOpacity("--color-surface-variant-rgb"),
        "surface-tint": withOpacity("--color-surface-tint-rgb"),
        "surface-container-lowest": withOpacity(
          "--color-surface-container-lowest-rgb"
        ),
        "surface-container-low": withOpacity(
          "--color-surface-container-low-rgb"
        ),
        "surface-container": withOpacity("--color-surface-container-rgb"),
        "surface-container-high": withOpacity(
          "--color-surface-container-high-rgb"
        ),
        "surface-container-highest": withOpacity(
          "--color-surface-container-highest-rgb"
        ),
        "on-surface": withOpacity("--color-on-surface-rgb"),
        "on-surface-variant": withOpacity("--color-on-surface-variant-rgb"),
        "inverse-surface": withOpacity("--color-inverse-surface-rgb"),
        "inverse-on-surface": withOpacity("--color-inverse-on-surface-rgb"),

        // Text, Borders & Outlines
        "text-primary": withOpacity("--color-on-surface-rgb"),
        "text-secondary": withOpacity("--color-on-surface-variant-rgb"),
        "text-muted": withOpacity("--color-text-muted-rgb"),
        outline: withOpacity("--color-outline-rgb"),
        "outline-variant": withOpacity("--color-outline-variant-rgb"),
        "border-subtle": withOpacity("--color-border-subtle-rgb"),

        // Semantic Status
        error: withOpacity("--color-error-rgb"),
        "on-error": withOpacity("--color-on-error-rgb"),
        "error-container": withOpacity("--color-error-container-rgb"),
        "on-error-container": withOpacity("--color-on-error-container-rgb"),
        success: withOpacity("--color-success-rgb"),
        "success-container": withOpacity("--color-success-container-rgb"),
        "on-success-container": withOpacity("--color-on-success-container-rgb"),
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta-sans)", "system-ui", "sans-serif"],
        headline: ["var(--font-plus-jakarta-sans)", "system-ui", "sans-serif"],
        body: ["var(--font-plus-jakarta-sans)", "system-ui", "sans-serif"],
        label: ["var(--font-plus-jakarta-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "1rem",
        "card-lg": "1.5rem",
        pill: "9999px",
      },
      spacing: {
        sidebar: "16rem",
        topbar: "4rem",
      },
      boxShadow: {
        ambient: "var(--shadow-ambient)",
        floating: "var(--shadow-floating)",
        "nav-bottom": "var(--shadow-nav-bottom)",
      },
      transitionTimingFunction: {
        curator: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        fast: "150ms",
        standard: "250ms",
      },
    },
  },
  plugins: [],
};

export default config;

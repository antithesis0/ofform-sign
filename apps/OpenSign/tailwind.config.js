/** @type {import('tailwindcss').Config} */

// OFFORM THEME -- values from the ofform brand package (swurv-sites design/ofform/system/tokens.json):
//   ink #111111  paper #F5F4F0  uv #B49AFF  carbon #252525  neutral #888888  mist #E4E2DE  uvText #6040B5
// Rules from its guide: ultraviolet for actions with ink on it; uvText for accent text on light
// surfaces (uv itself is too pale for text on paper); 4-8px corners.
//
// The theme KEYS (opensigncss / opensigndark) are deliberately unchanged: they are referenced
// as Tailwind variants and compared as data-theme literals across ~12 components.

const offormShared = {
  success: "#176B46",
  "success-content": "#FFFFFF",
  warning: "#F59E0B",
  "warning-content": "#111111",
  error: "#B42318",
  "error-content": "#FFFFFF",

  "--rounded-btn": "0.5rem",
  "--rounded-box": "0.5rem",
  "--rounded-badge": "0.25rem",
  "--tab-border": "2px",
  "--tab-radius": "0.5rem"
};

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // loaded in index.html
        sans: ["Geist", "Arial", "sans-serif"],
        display: ["Space Grotesk", "Arial", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"]
      }
    }
  },
  plugins: [
    require("daisyui"),
    function ({ addUtilities, addVariant }) {
      // ✅ Variants that match html[data-theme="..."] (or any ancestor with data-theme)
      addVariant("opensigncss", '[data-theme="opensigncss"] &');
      addVariant("opensigndark", '[data-theme="opensigndark"] &');

      addUtilities({
        // Prevent iOS long-press popup
        ".touch-callout-none": {
          "-webkit-touch-callout": "none"
        },
        // Disabled button. Was hardcoded VS Code grey; now reads the per-theme
        // --btn-disabled-* variables so it is correct in light mode too.
        ".op-btn-vscode-disabled": {
          "background-color": "var(--btn-disabled-bg) !important",
          color: "var(--btn-disabled-color) !important",
          "border-color": "var(--btn-disabled-border) !important",
          cursor: "not-allowed !important",
          opacity: "1 !important",
          "&:hover": {
            "background-color": "var(--btn-disabled-bg) !important",
            color: "var(--btn-disabled-color) !important",
            "border-color": "var(--btn-disabled-border) !important",
            transform: "none !important"
          }
        },
        // Dark mode icon improvements using DaisyUI theme detection
        '[data-theme="opensigndark"] .icon-improved': {
          color: "#E0E0E0 !important"
        },
        '[data-theme="opensigndark"] .icon-muted': {
          color: "#9CA3AF !important"
        },
        '[data-theme="opensigndark"] .icon-disabled': {
          color: "#6B7280 !important"
        },
        // Gray text utilities are remapped per theme in
        // src/styles/swurv-overrides.css (single source of truth), not here --
        // !important in a utility would override that file.
        // CSS variable utilities that work with arbitrary values
        ".icon-themed": {
          color: "var(--icon-color)"
        },
        ".icon-themed-muted": {
          color: "var(--icon-color-muted)"
        },
        ".icon-themed-disabled": {
          color: "var(--icon-color-disabled)"
        },
        ".btn-themed-disabled": {
          "background-color": "var(--btn-disabled-bg)",
          color: "var(--btn-disabled-color)",
          "border-color": "var(--btn-disabled-border)",
          cursor: "not-allowed",
          "&:hover": {
            "background-color": "var(--btn-disabled-bg)",
            color: "var(--btn-disabled-color)",
            "border-color": "var(--btn-disabled-border)",
            transform: "none"
          }
        }
      });
    }
  ],
  daisyui: {
    // themes: true,
    themes: [
      {
        opensigndark: {
          ...offormShared,
          info: "#B49AFF",
          "info-content": "#111111",
          primary: "#B49AFF",
          "primary-content": "#111111",
          secondary: "#F5F4F0",
          "secondary-content": "#111111",
          accent: "#B49AFF",
          "accent-content": "#111111",
          neutral: "#252525",
          "neutral-content": "#E4E2DE",
          "base-100": "#111111",
          "base-200": "#1B1B1B",
          "base-300": "#252525",
          "base-content": "#F5F4F0",
          "--icon-color": "#E4E2DE",
          "--icon-color-muted": "#A5A5A5",
          "--icon-color-disabled": "#6B6B6B",
          "--btn-disabled-bg": "#252525",
          "--btn-disabled-color": "#888888",
          "--btn-disabled-border": "#3A3A3A",
          "--navbar-padding": "0.8rem",
          "--border-color": "rgba(255, 255, 255, 0.12)",
          "--tooltip-color": "#252525"
        }
      },
      {
        // Default theme (index.html, src/index.jsx, ThemeToggle.jsx).
        opensigncss: {
          ...offormShared,
          info: "#6040B5",
          "info-content": "#FFFFFF",
          primary: "#B49AFF",
          "primary-content": "#111111",
          secondary: "#111111",
          "secondary-content": "#FFFFFF",
          accent: "#6040B5",
          "accent-content": "#FFFFFF",
          neutral: "#E4E2DE",
          "neutral-content": "#252525",
          "base-100": "#FFFFFF",
          "base-200": "#F5F4F0",
          "base-300": "#ECEAE5",
          "base-content": "#111111",
          "--icon-color": "#252525",
          "--icon-color-muted": "#5F5F5F",
          "--icon-color-disabled": "#888888",
          "--btn-disabled-bg": "#E4E2DE",
          "--btn-disabled-color": "#888888",
          "--btn-disabled-border": "#E4E2DE",
          "--navbar-padding": "0.8rem",
          "--border-color": "#E4E2DE",
          "--tooltip-color": "#111111"
        }
      }
    ],
    prefix: "op-"
  }
};

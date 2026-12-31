import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F6F7F9",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#0F172A",
          muted: "#475569",
          subtle: "#64748B",
        },
        brand: {
          50: "#EFF6FF",
          100: "#DBEAFE",
          600: "#1D4ED8",
          700: "#1E40AF",
          900: "#172554",
        },
        profit: {
          50: "#ECFDF5",
          600: "#059669",
          700: "#047857",
        },
        loss: {
          50: "#FEF2F2",
          600: "#DC2626",
          700: "#B91C1C",
        },
        warn: {
          50: "#FFFBEB",
          600: "#D97706",
          700: "#B45309",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15, 23, 42, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;

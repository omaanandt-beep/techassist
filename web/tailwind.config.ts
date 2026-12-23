import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#06070A",
        surface: "#0C0F15",
        elevated: "#121620",
        hairline: "rgba(255,255,255,0.08)",
        "severity-safe": "#10B981",
        "severity-admin": "#38BDF8",
        "severity-caution": "#F59E0B",
        "severity-dangerous": "#EF4444",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#F7F5F1",
        surface: "#FFFFFF",
        "border-warm": "#E8E4DD",
        "text-primary": "#1F1D1A",
        "text-secondary": "#6B6560",
        accent: {
          DEFAULT: "#7C8B6F",
          light: "#9BAD8C",
          dark: "#5E6B54",
          muted: "#EBF0E7",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

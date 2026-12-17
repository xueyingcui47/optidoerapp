import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "PingFang SC", "Microsoft YaHei", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#eef3ff",
          100: "#e0e8ff",
          200: "#c4d3fe",
          300: "#9cb4fd",
          400: "#6f91fb",
          500: "#4772fa",
          600: "#3a5fe0",
          700: "#2f4dba",
          800: "#2a4196",
          900: "#263877",
        },
      },
    },
  },
  plugins: [],
};

export default config;

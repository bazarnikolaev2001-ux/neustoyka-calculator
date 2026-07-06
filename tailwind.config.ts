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
        brand: {
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#bae0fd",
          400: "#4d9cf5",
          500: "#2b7fe8",
          600: "#1a6fd4",
          700: "#1558b0",
          800: "#164a8f",
          900: "#173f75",
        },
        accent: {
          red: "#dc2626",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.03)",
        elevated:
          "0 8px 24px -6px rgb(26 111 212 / 0.1), 0 4px 12px -4px rgb(15 23 42 / 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;

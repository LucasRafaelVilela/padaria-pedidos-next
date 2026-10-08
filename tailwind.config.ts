import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brown: {
          100: "#F5E6D3",
          200: "#E8C9AD",
          600: "#8B4513",
          700: "#6B3410",
          800: "#4A1F0A",
          900: "#2C1208",
        },
        gold: {
          100: "#FEF3C7",
          300: "#F0B429",
          500: "#D4971A",
          600: "#C8860A",
          700: "#A0680A",
        },
        cream: {
          50: "#FFFDF9",
          100: "#FDF9F0",
          200: "#F8F2E4",
          300: "#EFE4CC",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "serif"],
        sans: ["Lato", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

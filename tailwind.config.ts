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
        paper: {
          DEFAULT: "#F6F0E4",
          ink: "#ECE4D4",
          card: "#FFFDF9",
        },
        ink: {
          DEFAULT: "#181C1F",
          soft: "#272D32",
        },
        navy: {
          DEFAULT: "#181C1F",
          dark: "#0F1214",
        },
        maroon: {
          DEFAULT: "#A1373B",
          dark: "#7E2930",
          soft: "#FAECEC",
        },
        mustard: {
          DEFAULT: "#EC9D38",
          dark: "#D1821F",
          light: "#FDF4E3",
        },
        amberBrand: {
          DEFAULT: "#EC9D38",
          dark: "#D1821F",
          light: "#FDF4E3",
        },
        teal: {
          DEFAULT: "#2C6779",
          dark: "#1E4B59",
          deep: "#13343E",
          soft: "#E8F1F4",
        },
        petrol: {
          DEFAULT: "#2C6779",
          dark: "#1E4B59",
          deep: "#13343E",
          soft: "#E8F1F4",
        },
        muted: "#5B6166",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        tram: "18px",
      },
      boxShadow: {
        tram: "0 24px 60px -22px rgba(24, 28, 31, 0.14), 0 6px 18px -6px rgba(24, 28, 31, 0.06)",
        "tram-card": "0 16px 40px -18px rgba(24, 28, 31, 0.11), 0 4px 12px -4px rgba(24, 28, 31, 0.05)",
        "tram-hard": "0 8px 22px -8px rgba(24, 28, 31, 0.16)",
      },
    },
  },
  plugins: [],
};
export default config;

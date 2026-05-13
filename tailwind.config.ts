import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      animation: {
        "fade-in": "fadeIn 220ms ease-out",
        "pulse-ring": "pulseRing 2.4s cubic-bezier(0.215, 0.61, 0.355, 1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseRing: {
          "0%": { boxShadow: "0 0 0 0 rgba(34, 211, 238, 0.55)" },
          "70%": { boxShadow: "0 0 0 18px rgba(34, 211, 238, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(34, 211, 238, 0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;

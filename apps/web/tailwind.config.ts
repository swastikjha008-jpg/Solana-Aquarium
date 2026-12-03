import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "ocean-deep": "#123A6B",
        "ocean-blue": "#2E7CC0",
        "water-blue": "#7FC6E6",
        "water-light": "#EAF7FB",
        frost: "#F5FBFF",
        ink: "#102A43",
        slate: "#45647D",
        aqua: "#5ED9E6",
        ok: "#168A72",
        bad: "#D9534F",
        "toy-yellow": "#F8D34F",
        "toy-coral": "#F59B7C",
      },
      fontFamily: {
        display: ["var(--font-anton)", "Impact", "sans-serif"],
        brand: ["var(--font-archivo)", "Impact", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        "offset": "4px 4px 0 #123A6B",
        "offset-sm": "3px 3px 0 #123A6B",
      },
      keyframes: {
        dash: { to: { strokeDashoffset: "-24" } },
        bob: { "0%,100%": { transform: "translateY(0) rotate(-2deg)" }, "50%": { transform: "translateY(-6px) rotate(2deg)" } },
      },
      animation: {
        dash: "dash 1.6s linear infinite",
        bob: "bob 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        fond: "#F6F5F3",
        encre: "#12123A",
        gris: "#5B5B6E",
        bordure: "#E4E2DE",
        orange: {
          50: "#FFF7ED",
          100: "#FFEDD5",
          200: "#FED7AA",
          300: "#FDBA74",
          400: "#FB923C",
          500: "#F97316",
          600: "#F2600C",
          700: "#C2410C",
          800: "#9A2A06",
        },
        statut: {
          ok: "#15803D",
          okFond: "#DCFCE7",
          bientot: "#B45309",
          bientotFond: "#FEF3C7",
          retard: "#B91C1C",
          retardFond: "#FEE2E2",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        carte: "0 8px 24px rgba(18, 18, 58, 0.06)",
      },
      borderRadius: {
        carte: "1.5rem",
      },
    },
  },
  plugins: [],
} satisfies Config;

import type { Config } from "tailwindcss";

// ALPHA VIBES — premium dark + gold streetwear theme.
// Token strategy: `paper` = (dark) backgrounds, `ink` = (light) foreground,
// `cognac` = gold accent. This flips the whole app to dark mode cohesively.
const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // foreground (text / "ink")
        ink: {
          DEFAULT: "#f5f2ea", // off-white text
          soft: "#c7c3ba",
          muted: "#8c897f",
        },
        // backgrounds / surfaces ("paper")
        paper: {
          DEFAULT: "#0a0a0c", // near-black page
          warm: "#141418", // alt section
          card: "#17171c", // card surface
        },
        // gold accent ("cognac")
        cognac: {
          50: "#fdf6e2",
          100: "#f9e9b8",
          200: "#f1d079",
          300: "#eaba44",
          400: "#e4a827", // bright gold (logo)
          500: "#dd9e1c", // primary accent
          600: "#c2871a", // hover
          700: "#986716",
          800: "#6d4a11",
          900: "#48310b",
        },
        sage: {
          100: "#1e2a1c",
          300: "#5a6b4a",
          500: "#8aa06a",
          700: "#b9cf99",
        },
        sale: "#ef5b43",
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": "0.6875rem",
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.5), 0 10px 30px -14px rgba(0,0,0,0.7)",
        lift: "0 18px 50px -18px rgba(0,0,0,0.85)",
        gold: "0 0 0 1px rgba(228,168,39,0.25), 0 12px 40px -12px rgba(228,168,39,0.35)",
      },
      maxWidth: {
        wide: "88rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "ken-burns": {
          "0%": { transform: "scale(1)" },
          "100%": { transform: "scale(1.12)" },
        },
        "glow-pulse": {
          "0%,100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease both",
        "fade-in": "fade-in 0.8s ease both",
        "slide-in": "slide-in 0.3s ease both",
        marquee: "marquee 30s linear infinite",
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        "ken-burns": "ken-burns 18s ease-out both",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
        "spin-slow": "spin-slow 24s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;

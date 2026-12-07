import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--primary-color)",
          hover: "var(--primary-hover)",
        },
        "primary-hover": "var(--primary-hover)",
        blush: "var(--secondary-bg)",
        canvas: "var(--site-background)",
        surface: "var(--card-background)",
        ink: "var(--text-main)",
        muted: "var(--text-muted)",
        line: "var(--border-color)",
        burgundy: "var(--footer-bg)",
        // Aliases for smooth migration of legacy tokens
        brown: {
          DEFAULT: "var(--primary-color)",
          light: "var(--primary-hover)",
        },
        cream: "var(--site-background)",
        "cream-dark": "var(--border-color)",
        gold: "var(--primary-color)",
      },
      fontSize: {
        // Fluid type scale (clamp)
        "hero-title": [
          "clamp(1.875rem, 1.2rem + 2.8vw, 3.75rem)",
          { lineHeight: "1.15", fontWeight: "600" },
        ],
        "section-title": [
          "clamp(1.375rem, 1.1rem + 1.2vw, 2.25rem)",
          { lineHeight: "1.25", fontWeight: "600" },
        ],
        "card-title": [
          "clamp(0.875rem, 0.82rem + 0.25vw, 1rem)",
          { lineHeight: "1.4", fontWeight: "500" },
        ],
        "body-fluid": [
          "clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)",
          { lineHeight: "1.5", fontWeight: "400" },
        ],
        "price-fluid": [
          "clamp(0.9375rem, 0.9rem + 0.2vw, 1.0625rem)",
          { lineHeight: "1.4", fontWeight: "600" },
        ],
        "badge-fluid": [
          "clamp(0.75rem, 0.72rem + 0.15vw, 0.8125rem)",
          { lineHeight: "1.3", fontWeight: "500" },
        ],
        "nav-fluid": [
          "clamp(0.875rem, 0.85rem + 0.15vw, 0.9375rem)",
          { lineHeight: "1.4", fontWeight: "500" },
        ],
        eyebrow: [
          "0.75rem",
          { letterSpacing: "0.12em", fontWeight: "600" },
        ],
      },
      fontFamily: {
        sans: ["var(--font-poppins)", "var(--font-cairo)", "Poppins", "Cairo", "system-ui", "-apple-system", "sans-serif"],
        body: ["var(--font-poppins)", "var(--font-cairo)", "Poppins", "Cairo", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-poppins)", "var(--font-cairo)", "Poppins", "Cairo", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-poppins)", "var(--font-cairo)", "Poppins", "Cairo", "system-ui", "-apple-system", "sans-serif"],
      },
      maxWidth: {
        container: "1400px",
      },
      borderRadius: {
        luxury: "1rem",
      },
      boxShadow: {
        luxury: "0 20px 40px -15px rgba(45, 35, 38, 0.08)",
        "luxury-sm": "0 4px 16px -4px rgba(45, 35, 38, 0.06)",
      },
      animation: {
        shimmer: "shimmer 2s infinite linear",
        marquee: "marquee 25s linear infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;

const defaultTheme = require("tailwindcss/defaultTheme");

const reefColor = (name) => ({
  50: `rgb(var(--reef-${name}-50) / <alpha-value>)`,
  100: `rgb(var(--reef-${name}-100) / <alpha-value>)`,
  200: `rgb(var(--reef-${name}-200) / <alpha-value>)`,
  300: `rgb(var(--reef-${name}-300) / <alpha-value>)`,
  400: `rgb(var(--reef-${name}-400) / <alpha-value>)`,
  500: `rgb(var(--reef-${name}-500) / <alpha-value>)`,
  600: `rgb(var(--reef-${name}-600) / <alpha-value>)`,
  700: `rgb(var(--reef-${name}-700) / <alpha-value>)`,
  800: `rgb(var(--reef-${name}-800) / <alpha-value>)`,
  900: `rgb(var(--reef-${name}-900) / <alpha-value>)`,
});

module.exports = {
  darkMode: ["class", "[data-theme='dark']"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1280px",
      },
    },
    extend: {
      colors: {
        background: "rgb(var(--reef-background) / <alpha-value>)",
        foreground: "rgb(var(--reef-foreground) / <alpha-value>)",
        surface: "rgb(var(--reef-surface) / <alpha-value>)",
        card: {
          DEFAULT: "rgb(var(--reef-card) / <alpha-value>)",
          foreground: "rgb(var(--reef-card-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--reef-accent) / <alpha-value>)",
          foreground: "rgb(var(--reef-accent-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "rgb(var(--reef-muted) / <alpha-value>)",
          foreground: "rgb(var(--reef-muted-foreground) / <alpha-value>)",
        },
        border: "rgb(var(--reef-border) / <alpha-value>)",
        input: "rgb(var(--reef-input) / <alpha-value>)",
        ring: "rgb(var(--reef-ring) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--reef-primary) / <alpha-value>)",
          foreground: "rgb(var(--reef-primary-foreground) / <alpha-value>)",
          ...reefColor("primary"),
        },
        secondary: {
          DEFAULT: "rgb(var(--reef-secondary) / <alpha-value>)",
          foreground: "rgb(var(--reef-secondary-foreground) / <alpha-value>)",
          ...reefColor("secondary"),
        },
        success: {
          DEFAULT: "rgb(var(--reef-success) / <alpha-value>)",
          foreground: "rgb(var(--reef-success-foreground) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "rgb(var(--reef-warning) / <alpha-value>)",
          foreground: "rgb(var(--reef-warning-foreground) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--reef-danger) / <alpha-value>)",
          foreground: "rgb(var(--reef-danger-foreground) / <alpha-value>)",
        },
        info: {
          DEFAULT: "rgb(var(--reef-info) / <alpha-value>)",
          foreground: "rgb(var(--reef-info-foreground) / <alpha-value>)",
        },
        overlay: "rgb(var(--reef-overlay) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", ...defaultTheme.fontFamily.sans],
        mono: ["var(--font-mono)", ...defaultTheme.fontFamily.mono],
        display: ["var(--font-display)", ...defaultTheme.fontFamily.sans],
      },
      borderRadius: {
        xl: "calc(var(--reef-radius) + 6px)",
        lg: "calc(var(--reef-radius) + 2px)",
        md: "var(--reef-radius)",
        sm: "calc(var(--reef-radius) - 4px)",
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--reef-primary-500) / 0.35), 0 18px 35px -20px rgb(var(--reef-primary-500) / 0.45)",
        card: "0 10px 30px -12px rgb(var(--reef-shadow) / 0.45)",
        inner: "inset 0 0 0 1px rgb(var(--reef-border) / 0.9)",
      },
      keyframes: {
        "toast-in": {
          "0%": { transform: "translateY(16px)", opacity: 0 },
          "100%": { transform: "translateY(0)", opacity: 1 },
        },
        "toast-out": {
          "0%": { transform: "translateY(0)", opacity: 1 },
          "100%": { transform: "translateY(16px)", opacity: 0 },
        },
        "fade-in": {
          "0%": { opacity: 0 },
          "100%": { opacity: 1 },
        },
      },
      animation: {
        "toast-in": "toast-in 200ms ease-out",
        "toast-out": "toast-out 180ms ease-in forwards",
        "fade-in": "fade-in 250ms ease-out",
      },
      backgroundImage: {
        "reef-radiance": "radial-gradient(circle at 20% 20%, rgb(var(--reef-primary-200) / 0.65), transparent 60%), radial-gradient(circle at 80% 20%, rgb(var(--reef-secondary-200) / 0.7), transparent 60%), linear-gradient(135deg, rgb(var(--reef-background) / 1), rgb(var(--reef-surface) / 1))",
      },
    },
  },
  plugins: [
    function ({ addBase }) {
      addBase({
        ":root": {
          colorScheme: "light",
        },
        "[data-theme='dark']": {
          colorScheme: "dark",
        },
      });
    },
  ],
};

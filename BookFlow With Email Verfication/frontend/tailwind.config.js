/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#14161F",
          soft: "#2A2D3E",
        },
        paper: "#FAFAF8",
        dusk: {
          50: "#EFF1FA",
          100: "#DCE0F3",
          200: "#B7C0E6",
          300: "#8E9BD6",
          400: "#647BC4",
          500: "#3E4C8C",
          600: "#333F73",
          700: "#28325B",
          800: "#1E2645",
          900: "#141A2F",
        },
        ember: {
          50: "#FDF4E7",
          100: "#FBE7C6",
          200: "#F5CD8A",
          300: "#EFB255",
          400: "#E8A33D",
          500: "#D98D22",
          600: "#B5711A",
        },
        sage: {
          500: "#2F9E6E",
          600: "#25835A",
        },
        clay: {
          500: "#D64545",
          600: "#B93636",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
      },
      boxShadow: {
        panel: "0 1px 2px rgba(20, 22, 31, 0.04), 0 8px 24px -12px rgba(20, 22, 31, 0.12)",
      },
    },
  },
  plugins: [],
};

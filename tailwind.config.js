/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  // The MUI theme (src/theme.js) is the design system. Tailwind remains only
  // for layout utilities; its palette is aligned to the same canonical tokens
  // (yara-design-system/tokens.json) so a stray utility can never introduce a
  // second, default-Tailwind color language again.
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Estedad"', '"Segoe UI"', "Tahoma", "Arial", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#eff7f3",
          100: "#dcefe6",
          200: "#b8e8d4",
          300: "#8fd3b5",
          400: "#5faf8f",
          500: "#3f9573",
          600: "#2f7566",
          700: "#174a46",
          800: "#103733",
          900: "#0f3b37",
          950: "#0b2623",
        },
        cream: "#f6f5f0",
      },
    },
  },
  plugins: [],
}

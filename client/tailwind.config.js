/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        background: "#F8FAFC",
        "sidebar-bg": "#F7F9FC",
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Display', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

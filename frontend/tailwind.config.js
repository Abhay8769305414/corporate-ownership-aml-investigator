/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0f1d', // Rich deep slate/navy dark mode background
        card: '#131c31',       // Sleek card color
        border: '#1f2d4d',     // Subtle border color
        accent: '#3b82f6',     // Bright blue accent
        danger: '#ef4444',     // Crimson red for high risk
        warning: '#f59e0b',    // Gold for PEPs/warnings
        success: '#10b981',    // Emerald green for jurisdictions
      }
    },
  },
  plugins: [],
}

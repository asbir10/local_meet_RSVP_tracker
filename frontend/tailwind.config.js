/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14171f',
        brand: {
          50: '#eef4ff', 100: '#d9e6ff', 500: '#3358e0', 600: '#2846c2', 700: '#20399c',
        },
      },
    },
  },
  plugins: [],
};

// tailwind.config.js
module.exports = {
  content: [
    "./app/**/*.tsx",
    "./components/**/*.tsx",
    "./pages/**/*.tsx",
    "./src/**/*.tsx",
    "./**/*.js",
    "./**/*.ts",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        heading: ["Plus Jakarta Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};

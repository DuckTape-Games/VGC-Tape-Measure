// PostCSS runs after CSS is read; this plugin expands Tailwind's @-rules into styles.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

// Vite/Next imports this default export automatically; no app component calls it.
export default config;

// Webpack uses PostCSS; Turbopack already runs its dedicated Tailwind loader.
const config = {
  plugins: process.env.NERDOUT_WEBPACK_BUILD === '1' ? { '@tailwindcss/postcss': {} } : {},
};
export default config;

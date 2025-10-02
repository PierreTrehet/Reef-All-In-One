const shared = require("@ra1o/config/tailwind");

module.exports = {
  ...shared,
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}"
  ]
};

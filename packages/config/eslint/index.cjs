const { FlatCompat } = require("@eslint/eslintrc");

function createConfig(baseDirectory) {
  const compat = new FlatCompat({ baseDirectory });
  return [
    ...compat.extends("next/core-web-vitals", "next/typescript")
  ];
}

module.exports = createConfig;

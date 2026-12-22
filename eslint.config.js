// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // TypeScript checks these, and the rule can't follow expo-notifications' exports.
  { rules: { 'import/namespace': 'off' } },
  { ignores: ['dist/*'] },
]);

import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import security from "eslint-plugin-security";
import unusedImports from "eslint-plugin-unused-imports";
import vue from "eslint-plugin-vue";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "**/build/",
    "**/dist/",
    "apps/web/.nuxt/",
    "apps/web/.output/",
    "**/*.spec.ts",
    "apps/api/src/generated/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  security.configs.recommended,
  vue.configs["flat/recommended"],
  prettier,
  {
    plugins: { "unused-imports": unusedImports },
    rules: {
      "unused-imports/no-unused-imports": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["**/*.vue"],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
    rules: {
      "no-undef": "off",
      "no-useless-assignment": "off",
      "@typescript-eslint/no-unused-expressions": "off",
      "vue/multi-word-component-names": "off",
      "vue/html-self-closing": [
        "error",
        { html: { void: "always", normal: "always", component: "always" } },
      ],
      "vue/valid-v-slot": ["error", { allowModifiers: true }],
      "vue/max-attributes-per-line": [
        "error",
        { singleline: { max: 10 }, multiline: { max: 1 } },
      ],
    },
  },
]);

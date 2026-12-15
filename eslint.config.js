import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "supabase/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // The core engine must stay language-agnostic: it may only see languages through the
    // LanguagePackManifest schema, never by importing a concrete pack.
    files: ["packages/core/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@sprachlern/pack-*", "**/language-packs/**"], message: "packages/core must not depend on a concrete language pack." }] },
      ],
    },
  },
);

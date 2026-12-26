import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    // The admin screens load their data in an effect when they open. Nearly all of them set state only after
    // the data arrives, which this rule cannot tell apart. Warnings for now; remove this when they are rewritten.
    files: ["app/admin/**", "components/admin/**"],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  // Same scope as before the ESLint CLI: the site itself, not the cloud functions or the maintenance scripts.
  globalIgnores([".next/**", "functions/**", "scripts/**"]),
]);

#!/usr/bin/env node
// Regenerates src/types/database.ts from the live Supabase schema.
// Run via: pnpm --filter @timeline/shared db:types

import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PROJECT_ID = "qqjkgmtiqijmeavmatal";
const OUT_PATH = fileURLToPath(new URL("../src/types/database.ts", import.meta.url));

const header = `// Generated from the live Supabase schema - do not hand-edit.
// Regenerate with: pnpm --filter @timeline/shared db:types
// (wraps: supabase gen types typescript --project-id ${PROJECT_ID})

`;

const generated = execSync(`supabase gen types typescript --project-id ${PROJECT_ID}`, {
  encoding: "utf-8",
});

writeFileSync(OUT_PATH, header + generated);
console.log(`Wrote ${OUT_PATH}`);

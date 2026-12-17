/** Writes contract/*.schema.json from contract/schema.ts and contract/template.ts. */
import fs from "node:fs";
import path from "node:path";
import { jsonSchemaFiles } from "../contract/json-schema.ts";

for (const [name, text] of Object.entries(jsonSchemaFiles())) {
  const file = path.resolve(import.meta.dirname, "../contract", name);
  fs.writeFileSync(file, text);
  console.log(`✔ ${path.relative(process.cwd(), file)}`);
}

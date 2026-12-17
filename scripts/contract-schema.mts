/** Writes contract/project.schema.json from contract/schema.ts. */
import fs from "node:fs";
import path from "node:path";
import { projectJsonSchemaText } from "../contract/json-schema.ts";

const file = path.resolve(import.meta.dirname, "../contract/project.schema.json");
fs.writeFileSync(file, projectJsonSchemaText());
console.log(`✔ ${path.relative(process.cwd(), file)}`);

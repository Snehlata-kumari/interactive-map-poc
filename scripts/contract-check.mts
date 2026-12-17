/**
 * Checks project files against the contract (contract/):
 *
 *   npm run contract:check                 # data/project.json, every data/pocs/<slug>/project.json, contract/examples/*
 *   npm run contract:check -- a.json b.json
 *
 * Exits with 1 if any file has an error; warnings are listed but pass.
 */
import fs from "node:fs";
import path from "node:path";
import { CONTRACT_VERSION, validateProject } from "../contract/index.ts";
import { projectJsonSchemaText } from "../contract/json-schema.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const given = process.argv.slice(2);
const files = given.length
  ? given
  : [
      path.join(ROOT, "data/project.json"),
      ...fs.readdirSync(path.join(ROOT, "data/pocs")).map((d) => path.join(ROOT, "data/pocs", d, "project.json")),
      ...fs.readdirSync(path.join(ROOT, "contract/examples")).map((f) => path.join(ROOT, "contract/examples", f)),
    ].filter((f) => f.endsWith(".json") && fs.existsSync(f));

let failed = 0;
console.log(`Contract ${CONTRACT_VERSION}`);
const schemaFile = path.join(ROOT, "contract/project.schema.json");
if (!fs.existsSync(schemaFile) || fs.readFileSync(schemaFile, "utf8") !== projectJsonSchemaText()) {
  failed++;
  console.log("✖ contract/project.schema.json is out of date: run npm run contract:schema");
}
for (const file of files) {
  const issues = validateProject(JSON.parse(fs.readFileSync(file, "utf8")));
  const errors = issues.filter((i) => i.severity === "error");
  if (errors.length) failed++;
  console.log(`${errors.length ? "✖" : "✔"} ${path.relative(ROOT, path.resolve(file))}: ${errors.length} errors, ${issues.length - errors.length} warnings`);
  for (const i of issues.slice(0, 40)) console.log(`   ${i.severity === "error" ? "error  " : "warning"} ${i.path}: ${i.message}`);
  if (issues.length > 40) console.log(`   … ${issues.length - 40} more`);
}
process.exit(failed ? 1 : 0);

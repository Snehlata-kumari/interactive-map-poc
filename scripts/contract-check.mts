/**
 * Checks project files against the contract (contract/):
 *
 *   npm run contract:check                 # data/project.json, every data/pocs/<slug>/project.json, contract/examples/*
 *   npm run contract:check -- a.json b.json
 *
 * The generated JSON Schema must be up to date. (Templates, and checking a
 * project against its template, are the editor repo's: npm run templates:check there.)
 *
 * Exits with 1 if any file has an error; warnings are listed but pass.
 */
import fs from "node:fs";
import path from "node:path";
import { CONTRACT_VERSION, validateProject, type Issue } from "../contract/index.ts";
import { jsonSchemaFiles } from "../contract/json-schema.ts";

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
const read = (file: string): unknown => JSON.parse(fs.readFileSync(file, "utf8"));
const report = (name: string, issues: Issue[]) => {
  const errors = issues.filter((i) => i.severity === "error");
  if (errors.length) failed++;
  console.log(`${errors.length ? "✖" : "✔"} ${name}: ${errors.length} errors, ${issues.length - errors.length} warnings`);
  for (const i of issues.slice(0, 40)) console.log(`   ${i.severity === "error" ? "error  " : "warning"} ${i.path}: ${i.message}`);
  if (issues.length > 40) console.log(`   … ${issues.length - 40} more`);
};

console.log(`Contract ${CONTRACT_VERSION}`);
for (const [name, text] of Object.entries(jsonSchemaFiles())) {
  const file = path.join(ROOT, "contract", name);
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) {
    failed++;
    console.log(`✖ contract/${name} is out of date: run npm run contract:schema`);
  }
}

for (const file of files) {
  const json = read(file);
  report(path.relative(ROOT, path.resolve(file)), validateProject(json));
}
process.exit(failed ? 1 : 0);

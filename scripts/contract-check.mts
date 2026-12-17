/**
 * Checks project files against the contract (contract/):
 *
 *   npm run contract:check                 # data/project.json, every data/pocs/<slug>/project.json, contract/examples/*
 *   npm run contract:check -- a.json b.json
 *
 * Also checks every templates/<id>/template.json, and each project against
 * its template: the one named in data/pocs/pocs.json for a POC, else the
 * file's own `template.id`. The generated JSON Schemas must be up to date.
 *
 * Exits with 1 if any file has an error; warnings are listed but pass.
 */
import fs from "node:fs";
import path from "node:path";
import { CONTRACT_VERSION, validateProject, type ContractProject, type Issue } from "../contract/index.ts";
import { jsonSchemaFiles } from "../contract/json-schema.ts";
import { TemplateManifest, validateAgainstTemplate, validateTemplate, type ContractTemplate } from "../contract/template.ts";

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

// Templates, by id.
const templates = new Map<string, ContractTemplate>();
const templateDir = path.join(ROOT, "templates");
for (const id of fs.existsSync(templateDir) ? fs.readdirSync(templateDir) : []) {
  const file = path.join(templateDir, id, "template.json");
  if (!fs.existsSync(file)) continue;
  const json = read(file);
  const issues = validateTemplate(json);
  const parsed = TemplateManifest.safeParse(json);
  if (parsed.success && parsed.data.id !== id) issues.push({ severity: "error", path: "id", message: `"${parsed.data.id}" must match its folder "${id}"` });
  report(path.relative(ROOT, file), issues);
  if (parsed.success) templates.set(id, parsed.data);
}

// Which template a POC uses, from the registry.
const registryFile = path.join(ROOT, "data/pocs/pocs.json");
const registry = fs.existsSync(registryFile) ? (read(registryFile) as { slug: string; template?: string; pages?: boolean }[]) : [];
for (const poc of registry) {
  if (poc.template && !templates.has(poc.template)) report(`data/pocs/pocs.json [${poc.slug}]`, [{ severity: "error", path: "template", message: `no templates/${poc.template}/template.json` }]);
  if (!poc.pages && !poc.template) report(`data/pocs/pocs.json [${poc.slug}]`, [{ severity: "warning", path: "template", message: "no template: the editor can't build its panels" }]);
}
const templateFor = (file: string, json: unknown) => {
  const rel = path.relative(ROOT, path.resolve(file)).split(path.sep);
  const poc = rel[0] === "data" && rel[1] === "pocs" ? registry.find((p) => p.slug === rel[2]) : undefined;
  if (poc) return poc.pages ? undefined : poc.template;
  const own = json && typeof json === "object" && "template" in json ? (json.template as { id?: unknown }) : undefined;
  return typeof own?.id === "string" ? own.id : undefined;
};

for (const file of files) {
  const json = read(file);
  const issues = validateProject(json);
  const id = templateFor(file, json);
  const template = id ? templates.get(id) : undefined;
  if (id && !template) issues.push({ severity: "error", path: "template", message: `template "${id}" not found in templates/` });
  // Against the template only once the file itself is valid.
  if (template && !issues.some((i) => i.severity === "error")) issues.push(...validateAgainstTemplate(json as ContractProject, template));
  report(`${path.relative(ROOT, path.resolve(file))}${template ? ` (${template.id})` : ""}`, issues);
}
process.exit(failed ? 1 : 0);

/**
 * Tries a project's `dataSource.units` and says what doesn't fit:
 *
 *   npm run units:check -- uae                          # calls the API (address and token from .env.local)
 *   npm run units:check -- uae --sample response.json   # a saved response instead, no network
 *   npm run units:check -- project                      # the main project (data/project.json)
 *
 * Prints counts and field problems, never prices. Exits with 1 when the
 * settings or the call fail, or no unit matches. Keep real responses out of
 * the repo: they hold the client's prices.
 */
import fs from "node:fs";
import path from "node:path";
import { at, readUnits, reportProblems, type ContractProject } from "../contract/index.ts";
import { validateProject } from "../contract/validate.ts";
import { loadUnits } from "../lib/server/units-api.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const [name, flag, sample] = process.argv.slice(2);
if (!name || (flag && (flag !== "--sample" || !sample))) {
  console.error("Usage: npm run units:check -- <poc slug | project> [--sample response.json]");
  process.exit(2);
}
const slug = name === "project" ? "" : name;
const file = path.join(ROOT, "data", slug ? `pocs/${slug}` : "", "project.json");
const read = (f: string): unknown => JSON.parse(fs.readFileSync(f, "utf8"));

try {
  const json = read(file);
  const wrong = validateProject(json).filter((i) => i.path.startsWith("dataSource"));
  for (const i of wrong) console.log(`${i.severity} ${i.path}: ${i.message}`);
  if (wrong.some((i) => i.severity === "error")) process.exit(1);
  const project = json as ContractProject;
  const source = project.dataSource?.units;
  if (!source) throw new Error(`${path.relative(ROOT, file)} has no dataSource.units`);
  const fromSample = () => {
    const items = at(read(sample), source.list);
    if (!Array.isArray(items)) throw new Error(`the sample has no list at ${source.list ? `"${source.list}"` : "its top"}`);
    return readUnits(project, source, items);
  };
  const { report } = sample ? fromSample() : await loadUnits(project, slug);
  console.log(`${report.items} units from the API; ${report.matched} of ${report.matched + report.missing.length} linked units matched`);
  const problems = reportProblems(report);
  console.log(problems.length ? `- ${problems.join("\n- ")}` : "Nothing to fix.");
  process.exit(report.matched ? 0 : 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

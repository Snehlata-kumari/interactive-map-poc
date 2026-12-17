/** The project contract: schema, versions and validation. See README.md. */
export * from "./schema.ts";
export { CONTRACT_VERSION, majorOf, migrate } from "./version.ts";
export { validateProject, type Issue } from "./validate.ts";

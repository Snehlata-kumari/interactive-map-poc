/** The contract as JSON Schema (draft 2020-12), for tools that don't run
 *  TypeScript (a backend, other repos). Written to project.schema.json by
 *  `npm run contract:schema`; contract:check fails while that file is stale. */
import { z } from "zod";
import { Project } from "./schema.ts";
import { CONTRACT_VERSION } from "./version.ts";

export const projectJsonSchema = () => ({
  ...z.toJSONSchema(Project, { target: "draft-2020-12", io: "input" }),
  $id: `https://interactive-map.local/contract/${CONTRACT_VERSION}/project.schema.json`,
  title: `Interactive map project, contract ${CONTRACT_VERSION}`,
});

export const projectJsonSchemaText = () => JSON.stringify(projectJsonSchema(), null, 2) + "\n";

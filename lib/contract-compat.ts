/**
 * Type-check fails here if lib/schema.ts (the documented types the viewer
 * uses) and the contract (contract/schema.ts) drift apart. The viewer reads
 * a resolved project (slots expanded, contract/resolve.ts): that and
 * lib/schema.ts must each be assignable to the other, and every viewer
 * project must be a valid stored file. Change both together.
 */
import type { ContractProject, ResolvedProject } from "@/contract";
import type { Project } from "./schema";

type Assignable<From, To> = [From] extends [To] ? true : false;
const ok = <T extends true>(value: T) => value;

export const CONTRACT_COMPAT = [
  ok<Assignable<Project, ResolvedProject>>(true),
  ok<Assignable<ResolvedProject, Project>>(true),
  ok<Assignable<Project, ContractProject>>(true),
] as const;

/**
 * Type-check fails here if lib/schema.ts (the documented types the viewer
 * uses) and the contract (contract/schema.ts) drift apart: each must be
 * assignable to the other. Change both together.
 */
import type { ContractProject } from "@/contract";
import type { Project } from "./schema";

type Assignable<From, To> = [From] extends [To] ? true : false;
const ok = <T extends true>(value: T) => value;

export const CONTRACT_COMPAT = [
  ok<Assignable<Project, ContractProject>>(true),
  ok<Assignable<ContractProject, Project>>(true),
] as const;

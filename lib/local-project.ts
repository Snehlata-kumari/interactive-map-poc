import projectJson from "@/data/project.json";
import { toProject } from "./project";

/** data/project.json as a Project (an empty or partial file becomes an empty project). */
export const LOCAL_PROJECT = toProject(projectJson);

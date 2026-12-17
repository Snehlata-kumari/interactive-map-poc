/** The showcase POCs, from data/pocs/pocs.json: one project.json each in
 *  data/pocs/<slug>/, images in public/projects/<slug>/. Same schema and
 *  viewer as the main project; only the data differs. A POC is added by a
 *  folder and an entry in pocs.json (no code). (Which template a project is
 *  built on is the editor repo's business: the file may name it in `template`.) */
import registry from "@/data/pocs/pocs.json";

export interface Poc {
  slug: string;
  name: string;
  developer: string;
  location: string;
  /** The live experience the POC is modelled on (link on its card). */
  reference?: string;
  /** Built as its own pages under app/poc/<slug>/ (no project.json). */
  pages?: boolean;
  summary: string;
  /** The levels a visitor walks through. */
  flow: string[];
  cover: string;
}

export const POCS: Poc[] = registry;

export const getPoc = (slug: string) => POCS.find((p) => p.slug === slug);

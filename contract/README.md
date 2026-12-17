# Project contract

The JSON format shared by the POC site, the editor (`interactive-map-editor`)
and, later, the backend: one project file = one client project. This folder is
the master copy. It has no imports from the app, so it can be copied as-is
into the editor repo (planned for when the editor starts reading the contract).

| File | What |
|---|---|
| `schema.ts` | The format as Zod schemas, with comments. |
| `validate.ts` | `validateProject(json)`: a list of issues, each with a severity, a path built from ids (`scenes[mistral].hotspots[mis-4001].link`) and a message. |
| `version.ts` | `CONTRACT_VERSION`, `migrate(json)`: brings an older file up to date, in memory. |
| `json-schema.ts`, `project.schema.json` | The same format as JSON Schema (draft 2020-12), for tools that don't run TypeScript. Generated, don't edit. |
| `examples/` | Valid example files. `coral-one-floor-4.v1.json` uses the v1 additions on real Coral Bay files and units (sample prices and statuses). |

```bash
npm run contract:check    # every project file + the examples; fails on any error or a stale project.schema.json
npm run contract:schema   # rewrite project.schema.json after changing schema.ts
```

## Versions

A file says which version it was written for in `schemaVersion`. A file
without it is **version 0**, the format the POCs used before the contract
existed (`lib/schema.ts`).

**Version 1.0.0** is version 0 plus optional fields only, so every version-0
file is a valid version-1 file:

| Field | What |
|---|---|
| `schemaVersion` | `"1.0.0"` |
| `template` | `{ id, version }`: the template the project is built on |
| `revision` | Goes up with every save, so a save from an outdated copy can be refused |
| `entities` | Phases, buildings, floors, units… by stable id: `{ type, label, parent, categories, values, use }` |
| `resources` | Reusable media sets (a VR tour, a plan, photos) by stable id: `{ kind, label, scope, meta, items }` |
| `use` (project and entities) | Which resource fills each slot (plan, tour…): an id, or rules such as `{ when: { type: "2br" }, resource }` |
| `assets` | Files by content hash: `{ path, mime, width, height, bytes }`; media point at them as `asset:<hash>` |
| `editor` | The editor's own data (reference images, lines, styles); the site ignores it |
| `hotspots[].entity` | The entity an outline shows; several outlines may show one entity |

The site doesn't read the v1 fields yet: resolving entities and resources
into what the viewer shows comes next (`resolveProject`, milestone 2).

The validator checks, beyond the shape: every link, parent, angle, colour
category, filter, palette, plan scene, amenity and tour doorway exists; ids are
not used twice in a scene; points are 0–100; and for v1, entities' parents exist
and don't loop, `use` names existing resources that belong to that entity or
one above it, `when` names real categories / values, and every `asset:` exists.

## Changing the contract

- **Adding an optional field** is a minor version (1.1.0). Add it to
  `schema.ts` and to `lib/schema.ts` (the viewer's documented types:
  type-check fails in `lib/contract-compat.ts` until both agree), then run
  `npm run contract:schema` and `npm run contract:check`.
- **Anything else** (renaming, removing, changing a meaning) is a major
  version: bump `CONTRACT_VERSION`, add a step to `STEPS` in `version.ts`
  that converts the old shape, and list the change here.
- Copy the folder into the editor repo in the same change, once it has one.

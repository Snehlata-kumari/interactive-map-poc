import assert from "node:assert/strict";
import { test } from "node:test";
import { chainFromPath, chainPath, sideChain } from "../lib/project.ts";
import type { Project } from "../lib/schema.ts";

const angles = [{ label: "Front", scene: "front" }, { label: "Back", scene: "back" }];
const scene = (id: string, more = {}) => ({ id, title: id, image: "/x.webp", ...more });
const walk = (p: Project, path: string) => chainFromPath(p, path.split("/").filter(Boolean));
const ids = (c?: { id: string }[]) => c?.map((s) => s.id);

test("a building's sides replace each other on the path", () => {
  const p = { name: "P", rootScene: "map", scenes: [scene("map", { hotspots: [{ id: "h", points: [], link: "front" }] }), scene("front", { angles }), scene("back", { angles })] } as Project;
  const back = sideChain(walk(p, "front")!, p.scenes[2]);
  assert.deepEqual(ids(back), ["map", "back"]);
  assert.deepEqual(ids(walk(p, chainPath(p, back))), ["map", "back"]);
});

test("the start scene's other side opens, and leads back", () => {
  const p = { name: "P", rootScene: "front", scenes: [scene("front", { angles }), scene("back", { angles })] } as Project;
  const back = sideChain(walk(p, "")!, p.scenes[1]);
  assert.deepEqual(ids(walk(p, chainPath(p, back))), ["front", "back"]);
  assert.deepEqual(ids(sideChain(back, p.scenes[0])), ["front"]);
});

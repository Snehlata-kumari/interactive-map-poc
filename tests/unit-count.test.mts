import assert from "node:assert/strict";
import { test } from "node:test";
import { unitsIn } from "../lib/project.ts";
import type { Project, Scene } from "../lib/schema.ts";

const unit = (id: string) => ({ id, points: [], categories: { status: "available" } });
const scene = (s: Partial<Scene> & { id: string }): Scene => ({ title: s.id, image: "/x.webp", size: [1, 1], ...s });

test("a building's units include the floors nothing is drawn for, each once", () => {
  const p = {
    name: "", rootScene: "city",
    scenes: [
      scene({ id: "city", hotspots: [{ id: "t", points: [], link: "tower" }] }),
      scene({ id: "tower", parent: "city", hotspots: [{ id: "f2", points: [], link: "tower-f2" }] }),
      scene({ id: "tower-f1", parent: "tower", floor: 1, hotspots: [unit("1"), unit("2")] }),
      scene({ id: "tower-f2", parent: "tower", floor: 2, hotspots: [unit("3")] }),
    ],
  } as Project;
  assert.equal(unitsIn(p, "tower").length, 3);
  assert.equal(unitsIn(p, "city").length, 3);
  assert.equal(unitsIn(p, "tower-f1").length, 2);
});

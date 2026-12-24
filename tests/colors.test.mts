import assert from "node:assert/strict";
import { test } from "node:test";
import { validateProject } from "../contract/validate.ts";
import { hotspotColor } from "../lib/project.ts";
import type { Project } from "../lib/schema.ts";

test("a shape's own colour wins over its category's", () => {
  const p = { categories: { status: { label: "Status", options: [{ value: "sold", label: "Sold", color: "#ff0000" }] } } } as unknown as Project;
  const h = { id: "a", points: [], categories: { status: "sold" } };
  assert.equal(hotspotColor(p, h, "status"), "#ff0000");
  assert.equal(hotspotColor(p, { ...h, color: "#00ff00" }, "status"), "#00ff00");
  assert.equal(hotspotColor(p, { ...h, color: "#00ff00" }), "#00ff00");
});

test("an own colour is #rrggbb", () => {
  const errors = (color: string) =>
    validateProject({ name: "P", rootScene: "s", scenes: [{ id: "s", title: "S", image: "/s.webp", markers: [{ id: "m", point: [1, 1], label: "M", color }] }] }).filter((i) => i.severity === "error");
  assert.deepEqual(errors("#12ab9F"), []);
  assert.equal(errors("red").length, 1);
});

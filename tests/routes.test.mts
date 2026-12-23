import assert from "node:assert/strict";
import { test } from "node:test";
import { iconSrc } from "../contract/icons.ts";
import { distanceText, routeText, timeText } from "../contract/routes.ts";
import { validateProject } from "../contract/validate.ts";

test("route figures read naturally in km and miles", () => {
  assert.equal(distanceText(0.45, "km"), "450 m");
  assert.equal(distanceText(8.42, "km"), "8.4 km");
  assert.equal(distanceText(23.4, "km"), "23 km");
  assert.equal(distanceText(8.42, "mi"), "5.2 mi");
  assert.equal(timeText(12), "12 min");
  assert.equal(timeText(75), "1 h 15 min");
  assert.equal(timeText(60), "1 h");
  assert.equal(timeText(0.4), "1 min");
});

test("the project decides whether time, distance or both show", () => {
  const route = { distance: 8.4, minutes: 12 };
  assert.equal(routeText(route, undefined), "12 min · 8.4 km");
  assert.equal(routeText(route, { showDistance: false }), "12 min");
  assert.equal(routeText(route, { showTime: false, unit: "mi" }), "5.2 mi");
  assert.equal(routeText(route, { showTime: false, showDistance: false }), "");
  assert.equal(routeText({ minutes: 12 }, undefined), "12 min");
});

test("a route joins two places of its own scene", () => {
  const project = (route: object, extra = {}) => ({
    name: "P", rootScene: "s", ...extra,
    scenes: [{ id: "s", title: "S", image: "/s.webp", markers: [{ id: "home", point: [1, 1], label: "Home" }, { id: "mall", point: [9, 9], label: "Mall" }], routes: [{ id: "r", from: "home", to: "mall", ...route }] }],
  });
  const errors = (p: object) => validateProject(p).filter((i) => i.severity === "error").map((i) => i.path);
  assert.deepEqual(errors(project({ via: [[5, 5]], mode: "drive", distance: 2, minutes: 5, color: "#ff0000" }, { routes: { showDistance: false, color: "#00aa00" } })), []);
  assert.deepEqual(errors(project({ to: "gone" })), ["scenes[s].routes[r].to"]);
  assert.deepEqual(errors(project({ to: "home" })), ["scenes[s].routes[r]"]);
  assert.deepEqual(errors(project({ via: [[5, 500]] })), ["scenes[s].routes[r].via"]);
  assert.deepEqual(errors(project({ color: "red" })), ["scenes[s].routes[r].color"]);
});

test("a built-in icon becomes an image, others stay", () => {
  assert.match(iconSrc("builtin:cafe"), /^data:image\/svg\+xml,/);
  assert.equal(iconSrc("builtin:nothing"), iconSrc("builtin:info"));
  assert.equal(iconSrc("/icons/a.svg"), "/icons/a.svg");
});

/** The Units API standard, and the reference API that follows it. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { ApiError, checkUnitsResponse, reportProblems, standardSource, type ContractProject } from "../contract/index.ts";
import { REFERENCE_TOKEN, referenceUnits } from "../lib/server/reference-api.ts";
import { loadUnits } from "../lib/server/units-api.ts";

const ask = (path: string, token = REFERENCE_TOKEN) => {
  const url = new URL(path, "http://test");
  return referenceUnits(new Request(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} }), url.pathname.split("/").at(-2)!);
};
const slugs = readdirSync(new URL("../data/reference-api", import.meta.url)).map((f) => f.replace(".json", ""));

test("every project answers by the standard, page by page", async () => {
  for (const slug of slugs) {
    const first = await (await ask(`/v1/projects/${slug}/units`)).json();
    assert.deepEqual(checkUnitsResponse(first), [], slug);
    const ids = new Set<string>();
    for (let page = 1; ; page++) {
      const { units, total } = await (await ask(`/v1/projects/${slug}/units?page=${page}&pageSize=300`)).json();
      if (!units.length) { assert.equal(ids.size, total, slug); break; }
      units.forEach((u: { id: string }) => ids.add(u.id));
    }
  }
});

test("errors by the standard", async () => {
  for (const [path, status, token] of [["/v1/projects/uae/units", 401, ""], ["/v1/projects/uae/units", 401, "wrong"], ["/v1/projects/nope/units", 404], ["/v1/projects/..%2F..%2Fpackage/units", 404], ["/v1/projects/uae/units?page=0", 400], ["/v1/projects/uae/units?pageSize=501", 400], ["/v1/projects/uae/units?page=x", 400]] as const) {
    const res = await ask(path, token);
    assert.equal(res.status, status, path);
    assert.ok(ApiError.safeParse(await res.json()).success, path);
  }
});

test("the POCs connect to it over HTTP and every linked unit is found", async () => {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url!, "http://x");
    const out = await referenceUnits(new Request(url, { headers: { authorization: req.headers.authorization ?? "" } }), url.pathname.split("/").at(-2)!);
    res.writeHead(out.status, { "Content-Type": "application/json" }).end(await out.text());
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.REFERENCE_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  try {
    for (const slug of slugs) {
      const p = JSON.parse(readFileSync(new URL(`../data/pocs/${slug}/project.json`, import.meta.url), "utf8")) as ContractProject;
      const { units, report } = await loadUnits(p, slug);
      assert.deepEqual(reportProblems(report), [], slug);
      assert.equal(units.length, report.matched, slug);
    }
  } finally {
    delete process.env.REFERENCE_API_URL;
    server.close();
  }
});

test("the checker names the unit and the field", () => {
  const good = { apiVersion: "1.0", projectId: "p", currency: "AED", areaUnit: "sqm", updatedAt: "2026-01-01T00:00:00Z", page: 1, pageSize: 200, total: 1, units: [{ id: "A-1", kind: "apartment", type: "2br", status: "available", price: null }] };
  assert.deepEqual(checkUnitsResponse(good), []);
  const bad = checkUnitsResponse({ ...good, currency: "dirham", units: [{ ...good.units[0], status: "Gone", price: "12" }, { ...good.units[0], id: "A 2" }] });
  assert.equal(bad.length, 4);
  assert.ok(bad.some((x) => x.startsWith('unit "A-1" status:')) && bad.some((x) => x.startsWith('unit "A 2" id:')));
});

test("a project that follows the standard needs no mapping", () => {
  const { fields, link } = standardSource({ categories: { status: { label: "", options: [] }, view: { label: "", options: [] } }, values: { area: { label: "" } } });
  assert.deepEqual([fields, link], [{ status: { from: "status" }, view: { from: "attributes.view" }, area: { from: "areas.total" } }, "id"]);
});

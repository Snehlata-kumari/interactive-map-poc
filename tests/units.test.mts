/** Live units: two made-up clients whose APIs differ in every way the
 *  settings cover. No real client data in here. */
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { resolveProject, reportProblems, readUnits, validateProject, type ContractProject, type ContractUnitsSource } from "../contract/index.ts";
import { sharedPage, unitPage, withUnitDetails, withUnitOptions, withUnits } from "../lib/project.ts";
import { envKey, fetchItems, loadUnits, unitsResponse, unitsSource } from "../lib/server/units-api.ts";

const square = [[0, 0], [10, 0], [10, 10]] as [number, number][];

/** Client A: { units: [...] }, words of its own, bearer token. */
const project = (units: Partial<ContractUnitsSource> = {}): ContractProject => ({
  name: "Test", rootScene: "map",
  categories: {
    status: { label: "Status", options: [{ value: "available", label: "Available", color: "#00aa00" }, { value: "sold", label: "Sold", color: "#aa0000" }] },
    type: { label: "Type", options: [{ value: "villa-4", label: "Villa 4BR" }] },
  },
  values: { price: { label: "Price", prefix: "AED" }, area: { label: "Plot area", unit: "m²" } },
  dataSource: {
    units: {
      list: "units", matchBy: "label",
      fields: { status: { from: "status" }, type: { from: "model", map: { "4BHK": "villa-4" } }, area: { from: "size" }, price: { from: "price", showWhen: { status: ["available"] } } },
      ...units,
    },
  },
  scenes: [{
    id: "map", title: "Map", image: "/a.webp",
    hotspots: [
      { id: "h1", unitRef: "A-1", points: square, categories: { status: "available" }, values: { price: 999, area: 1 } },
      { id: "h2", unitRef: "A-2", points: square, categories: { status: "available" }, values: { price: 999 } },
      { id: "h3", points: square, values: { price: 999 } },
    ],
    details: { title: "A-2", unitRef: "A-2", image: "/b.webp", status: "available", stats: [{ label: "Bedrooms", value: 4 }, { label: "Price", value: 999 }, { label: "Plot area", value: 1 }], specs: [{ label: "Status", value: "Available" }, { label: "Zone", value: "North" }] },
  }],
});
const A = [
  { label: "A-1", status: "AVAILABLE", model: "4BHK", size: 800.0, price: 1000 },
  { label: "A-2", status: "Sold", model: "4BHK", size: "1,200", price: 2000 },
  { label: "A-3", status: "Available", model: "4BHK", size: 700, price: 3000 },
];
const run = (items: unknown[], p = project()) => readUnits(p, p.dataSource!.units!, items);

test("API words become the project's options; only linked units come out", () => {
  const { units, report } = run(A);
  assert.deepEqual(units.map((u) => u.id), ["A-1", "A-2"]);
  assert.deepEqual(units[0], { id: "A-1", categories: { status: "available", type: "villa-4" }, values: { area: 800, price: 1000 } });
  assert.equal(units[1].values.area, 1200);
  assert.deepEqual(reportProblems(report), []);
});

test("showWhen holds a price back, and the saved one doesn't show instead", () => {
  const { units } = run(A);
  assert.deepEqual(units[1].hide, ["price"]);
  assert.ok(!JSON.stringify(units).includes("2000"));
  const p = resolveProject(project());
  const [h1, h2, h3] = withUnits(p.scenes[0].hotspots!, units, "map");
  assert.equal(h1.values!.price, 1000);
  assert.deepEqual(h2.values, { area: 1200 });
  assert.equal(h2.categories!.status, "sold");
  assert.equal(h3.values!.price, 999, "an unlinked outline keeps its saved data");
});

test("until the first answer, live fields are left out of linked units only", () => {
  const p = resolveProject(project());
  const [h1, , h3] = withUnits(p.scenes[0].hotspots!, [], "map", { fields: ["status", "price"] });
  assert.deepEqual([h1.categories, h1.values, h3.values], [{}, { area: 1 }, { price: 999 }]);
});

test("a details page follows its unit", () => {
  const p = resolveProject(project());
  const d = withUnitDetails(p, p.scenes[0].details!, run(A).units);
  assert.equal(d.status, "sold");
  assert.deepEqual(d.stats, [{ label: "Bedrooms", value: 4 }, { label: "Plot area", value: 1200 }]);
  assert.deepEqual(d.specs, [{ label: "Status", value: "Sold" }, { label: "Zone", value: "North" }]);
});

test("a unit's own page says what its outline says", () => {
  const p = resolveProject(project());
  const details = { title: "h1", image: "/b.webp", status: "sold", specs: [{ label: "Price", value: "AED 1" }, { label: "Zone", value: "North" }] };
  const h = { ...p.scenes[0].hotspots![0], info: { details } };
  assert.deepEqual(unitPage(p, h), { ...details, status: "available", stats: undefined, unitRef: undefined, specs: [{ label: "Price", value: "AED 999" }, { label: "Zone", value: "North" }] });
  assert.deepEqual(unitPage(p, { ...h, values: {} })!.specs, [{ label: "Zone", value: "North" }], "a price held back is not on the page either");
});

test("a word nobody mapped shows as sent, is reported, and shows no price", () => {
  const { units, report } = run([{ ...A[0], status: "On hold" }]);
  assert.equal(units[0].categories.status, "On hold");
  assert.deepEqual(units[0].hide, ["price"]);
  assert.deepEqual(report.unknown, { status: ["On hold"] });
  assert.deepEqual(report.missing, ["A-2"]);
  const option = withUnitOptions(resolveProject(project()), units).categories!.status.options.at(-1)!;
  assert.deepEqual([option.value, option.label], ["On hold", "On hold"]);
});

test("missing, broken and repeated data is left out and reported", () => {
  const { units, report } = run([{ ...A[0], price: "ask us", size: null }, { ...A[0], price: 5 }, { status: "Sold" }]);
  assert.deepEqual(units[0].hide, ["area", "price"]);
  assert.deepEqual([report.unreadable, report.duplicates, report.withoutRef], [{ price: 1 }, ["A-1"], 1]);
});

test("the viewer's project holds no API settings", () => {
  assert.ok(!("dataSource" in resolveProject(project({ url: "https://client.example/units" }))));
});

test("the validator catches bad settings", () => {
  const errors = (units: Partial<ContractUnitsSource>) => validateProject(project(units)).filter((i) => i.severity === "error").map((i) => i.path);
  assert.deepEqual(errors({ url: "https://client.example/units" }), []);
  for (const url of ["http://client.example/units", "https://u:p@client.example/", "https://client.example/?api_key=1", "nope"])
    assert.deepEqual(errors({ url }), ["dataSource.units.url"], url);
  assert.deepEqual(errors({ fields: { nope: { from: "x" } } }), ["dataSource.units.fields.nope"]);
  assert.deepEqual(errors({ fields: { status: { from: "s", map: { S: "gone" } } } }), ["dataSource.units.fields.status.map"]);
  assert.deepEqual(errors({ fields: { price: { from: "p", showWhen: { status: ["available"] } } } }), ["dataSource.units.fields.price.showWhen"]);
});

// ── Over HTTP ──

let server: http.Server;
let base = "";
let failing = false;
/** Client B: nested fields, numbers as ids, an API key, paged three ways. */
const B = [1, 2, 3, 4, 5].map((n) => ({ ref: { no: n }, state: { code: n % 2 ? "S" : "A" }, pricing: { net: n * 100 } }));
before(async () => {
  server = http.createServer((req, res) => {
    const url = new URL(req.url!, base);
    const q = (k: string) => Number(url.searchParams.get(k));
    const send = (code: number, body: unknown) => res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    if (failing) return send(500, {});
    if (url.pathname === "/a") return req.headers.authorization === "Bearer secret-a" ? send(200, { units: A }) : send(401, {});
    if (url.pathname === "/moved") return res.writeHead(302, { Location: "/a" }).end();
    if (req.headers["x-client-key"] !== "secret-b") return send(403, {});
    if (url.pathname === "/page") return send(200, { data: { rows: B.slice((q("p") - 1) * 2, q("p") * 2) } });
    if (url.pathname === "/offset") return send(200, { data: { rows: B.slice(q("skip"), q("skip") + q("take")) } });
    if (url.pathname === "/next") return send(200, { data: { rows: B.slice(q("from"), q("from") + 2) }, links: { next: q("from") + 2 < B.length ? `/next?from=${q("from") + 2}` : null } });
    if (url.pathname === "/away") return send(200, { data: { rows: B }, links: { next: "https://elsewhere.example/" } });
    return send(200, { data: { rows: B } }); // ignores paging
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

test("client A: bearer token and address from the environment", async () => {
  const p = project({ auth: "bearer" });
  assert.equal(unitsSource(p, "test-a"), undefined, "no address, no API");
  process.env.UNITS_API_URL_TEST_A = `${base}/a`;
  await assert.rejects(loadUnits(p, "test-a"), /UNITS_API_TOKEN_TEST_A/);
  process.env.UNITS_API_TOKEN_TEST_A = "secret-a";
  assert.equal((await loadUnits(p, "test-a")).units.length, 2);
  assert.equal(envKey("coral-bay"), "CORAL_BAY");
});

test("client B: API key, nested fields, number refs, every kind of paging", async () => {
  const key = { "x-client-key": "secret-b" };
  const source = (path: string, paging?: ContractUnitsSource["paging"]) => ({ url: base + path, list: "data.rows", matchBy: "ref.no", paging, fields: {} });
  for (const s of [
    source("/page", { type: "page", param: "p" }),
    source("/offset", { type: "offset", param: "skip", sizeParam: "take", size: 2 }),
    source("/next?from=0", { type: "next", path: "links.next" }),
  ]) assert.deepEqual(await fetchItems(s, key), B, s.url);
  await assert.rejects(fetchItems(source("/ignores", { type: "page", param: "p" }), key), /same page twice/);
  await assert.rejects(fetchItems(source("/away", { type: "next", path: "links.next" }), key), /another host/);

  process.env.UNITS_API_TOKEN_TEST_B = "secret-b";
  const p = project({ url: `${base}/page`, auth: "api-key", header: "X-Client-Key", list: "data.rows", matchBy: "ref.no", paging: { type: "page", param: "p" }, fields: { status: { from: "state.code", map: { A: "available", S: "sold" } }, price: { from: "pricing.net" } } });
  p.scenes[0].hotspots![0].unitRef = "4";
  const { units } = await loadUnits(p, "test-b");
  assert.deepEqual(units, [{ id: "4", categories: { status: "available" }, values: { price: 400 } }]);
});

test("redirects, a wrong list path and failures", async (t) => {
  t.mock.method(console, "error", () => {});
  await assert.rejects(fetchItems({ url: `${base}/moved`, list: "units", matchBy: "label", fields: {} }));
  await assert.rejects(fetchItems({ url: `${base}/a`, list: "rows", matchBy: "label", fields: {} }, { Authorization: "Bearer secret-a" }), /no list at "rows"/);
  failing = true;
  assert.equal((await unitsResponse(project({ url: `${base}/a` }), "test-down")).status, 502);
  failing = false;
  assert.equal((await unitsResponse(project({ url: `${base}/a`, auth: "bearer" }), "test-a")).status, 200);
});

test("a page many units share is about the one it was opened from", () => {
  const p = resolveProject(project());
  const page = { title: "V-102", unitRef: "V-102", image: "/b.webp", status: "sold", subtitle: ["Villa 6BR", "Façade Type 3"], cutsheet: "/102.pdf", stats: [{ label: "Bedrooms", value: 6 }, { label: "Price", value: 9 }], specs: [{ label: "Unit", value: "Villa 102" }, { label: "Plot ID", value: "V-102" }, { label: "Façade", value: "Type 3" }, { label: "Finish", value: "Full" }], location: [{ label: "Cluster", value: "C7" }] };
  const h = { id: "V-007", points: square, categories: { status: "available" }, values: { price: 5 }, info: { title: "V-007", subtitle: "Villa 5BR · Façade Type 2 · Cluster C5", rows: [{ label: "Bedrooms", value: "5" }] } };
  assert.deepEqual(sharedPage(p, page, h), {
    ...page, title: "V-007", unitRef: "V-007", status: "available", subtitle: ["Villa 5BR", "Façade Type 2"], cutsheet: undefined,
    stats: [{ label: "Bedrooms", value: 5 }, { label: "Price", value: 5 }],
    specs: [{ label: "Unit", value: "Villa 007" }, { label: "Plot ID", value: "V-007" }, { label: "Façade", value: "Type 2" }, { label: "Finish", value: "Full" }],
    location: [{ label: "Cluster", value: "C5" }],
  });
  assert.equal(sharedPage(p, page, { ...h, id: "V-102", info: { title: "V-102" } }).cutsheet, "/102.pdf", "its own cutsheet stays");
});

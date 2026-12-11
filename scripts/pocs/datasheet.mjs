/**
 * The data-request workbook we send stakeholders with a POC:
 * docs/pocs/<slug>/data-request.xlsx, prefilled with the POC's demo values.
 * Yellow cells = theirs to fill or correct; white = ids the map uses.
 *
 * The Units sheet uses the SVG editor's `details` column names (hotspotId,
 * plotLabel, status, mdTypology, mdPlotArea), so the returned sheet can be
 * loaded into the editor and matched to shapes by id. Written as flat ODS
 * and converted with LibreOffice (no npm dependency).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** A cell: string / number, with a style (hd header, in input, tx text, ti
 *  title), or { f, v } a formula (OpenFormula, e.g. "of:=SUM([.B2:.B9])")
 *  with its result: LibreOffice keeps a flat ODS's stored results on
 *  conversion instead of recalculating, so give the right one. */
function cell(v, style = "tx") {
  if (v && typeof v === "object" && "f" in v) return `<table:table-cell table:style-name="${style}" table:formula="${esc(v.f)}" office:value-type="float" office:value="${v.v}"><text:p>${v.v}</text:p></table:table-cell>`;
  if (typeof v === "number") return `<table:table-cell table:style-name="${style}" office:value-type="float" office:value="${v}"><text:p>${v}</text:p></table:table-cell>`;
  return `<table:table-cell table:style-name="${style}" office:value-type="string"><text:p>${esc(v)}</text:p></table:table-cell>`;
}

/** rows: arrays of values or { v, s } cells. `widths` in cm per column. */
export function table(name, widths, rows) {
  const cols = widths.map((w, i) => `<table:table-column table:style-name="c${name.replace(/\W/g, "")}${i}"/>`).join("");
  const body = rows.map((r) => `<table:table-row>${r.map((c) => (c && typeof c === "object" && "v" in c && !("f" in c) ? cell(c.v, c.s) : cell(c))).join("")}</table:table-row>`).join("");
  const styles = widths.map((w, i) => `<style:style style:name="c${name.replace(/\W/g, "")}${i}" style:family="table-column"><style:table-column-properties style:column-width="${w}cm"/></style:style>`).join("");
  return { styles, xml: `<table:table table:name="${esc(name)}">${cols}${body}</table:table>` };
}

export const head = (cols) => cols.map((v) => ({ v, s: "hd" }));
export const fill = (v) => ({ v: v ?? "", s: "in" });

export async function writeDatasheet({ slug, project, assets, outDir }) {
  const opt = (cat, v) => project.categories?.[cat]?.options.find((o) => o.value === v)?.label ?? v ?? "";
  const about = project.about ?? {};
  const fact = (label) => about.facts?.find((f) => f.label.toLowerCase().startsWith(label))?.value ?? "";

  const readme = table("Read me", [6, 22], [
    [{ v: `${project.name}: data request`, s: "ti" }],
    [],
    ["What this is", "The data behind the interactive map. The POC shows demo values: please correct or complete them."],
    [{ v: "Yellow cells", s: "in" }, "Please fill in or correct."],
    ["White cells", "Ids the map uses to find each building / unit. Please don't change them."],
    [],
    ["Project", "Project facts, contacts and brand colour."],
    ["Buildings", "One row per building: name, floors, handover."],
    ["Units", "One row per unit. Columns hotspotId / plotLabel / status / mdTypology / mdPlotArea use the SVG editor's names, so this sheet can be loaded into the editor."],
    ["Amenities", "Amenities shown on the masterplan and in unit details."],
    ["Nearby", "Nearby places and travel time."],
    ["Payment plans", "One row per instalment."],
    ["Assets", "Every image / video / PDF the map uses, where to save it and what we need. Status 'placeholder' = still to send."],
    [],
    ["Units: status", (project.categories?.status?.options ?? []).map((o) => o.label).join(" / ")],
    ["Units: mdTypology", (project.categories?.type?.options ?? []).map((o) => o.label).join(" / ")],
    ["Units: area / price", `Area in ${project.values?.area?.unit ?? "the project's unit"}; price as a plain number (leave empty for "on request").`],
  ]);

  const projectSheet = table("Project", [6, 14, 14], [
    head(["Field", "Value (demo shown)", "Notes"]),
    ["Project name", fill(project.name), ""],
    ["Developer", fill(about.developer), ""],
    ["Location", fill(about.location), "Address or area, as it should appear"],
    ["Tagline", fill(about.tagline), ""],
    ["Description", fill(about.description), "2–4 sentences"],
    ["Handover / completion", fill(fact("handover") || fact("completion")), ""],
    ["Starting price", fill(fact("starting price") || fact("price")), ""],
    ["Brochure", fill(about.brochure), "Send the PDF; we host it"],
    ["Website", fill(about.website), ""],
    ["Sales phone", fill(project.contact?.phone), ""],
    ["WhatsApp", fill(project.contact?.whatsapp), ""],
    ["Sales email", fill(project.contact?.email), ""],
    ["Brand colour", fill(project.theme?.brand), "Hex, e.g. #7b2232"],
  ]);

  const buildingScenes = project.scenes.filter((s) => project.scenes.some((f) => f.parent === s.id && f.floor !== undefined) || (s.hotspots?.some((h) => h.categories) && !s.floor));
  const buildings = table("Buildings", [5, 8, 4, 4, 8], [
    head(["buildingId", "Name", "Floors", "Units", "Handover"]),
    ...buildingScenes.map((b) => {
      const floors = project.scenes.filter((f) => f.parent === b.id && f.floor !== undefined);
      const units = floors.length ? floors.reduce((n, f) => n + (f.hotspots?.length ?? 0), 0) : b.hotspots?.length ?? 0;
      return [b.id, fill(b.title), fill(floors.length || ""), fill(units), fill("")];
    }),
  ]);

  const unitRows = project.scenes.flatMap((s) => (s.hotspots ?? []).filter((h) => h.categories).map((h) => {
    const building = s.floor !== undefined ? project.scenes.find((p) => p.id === s.parent)?.title : s.title;
    const priceRow = h.info?.rows?.find((r) => r.label === "Price")?.value;
    return [h.id, h.label ?? h.id, s.id, building ?? "", s.floor ?? "", fill(opt("status", h.categories.status)), fill(opt("type", h.categories.type)),
      fill(h.values?.area), fill(h.values?.bedrooms), fill(h.values?.bathrooms), fill(h.values?.balcony), fill(h.values?.price ?? priceRow ?? ""), fill(opt("view", h.categories.view)), fill("")];
  }));
  const units = table("Units", [3.2, 3, 4, 3.5, 1.6, 2.4, 3.6, 2.4, 2, 2, 2, 3, 4, 5], [
    head(["hotspotId", "plotLabel", "scene", "building", "floor", "status", "mdTypology", "mdPlotArea", "bedrooms", "bathrooms", "balcony", "price", "view", "notes"]),
    ...unitRows,
  ]);

  const markerAmenities = project.scenes.flatMap((s) => (s.markers ?? []).filter((m) => m.category && !["landmarks", "malls", "mosques", "schools", "health"].includes(m.category)).map((m) => [m.id, fill(m.label), fill(project.markerCategories?.[m.category]?.label ?? m.category), fill(m.info?.description ?? ""), fill(m.icon ?? m.info?.image ?? "")]));
  const listed = Object.entries(project.amenities ?? {}).filter(([id]) => !markerAmenities.some((r) => r[0] === id)).map(([id, label]) => [id, fill(label), fill(""), fill(""), fill("")]);
  const amenities = table("Amenities", [4, 6, 4, 12, 9], [head(["amenityId", "Name", "Category", "Description", "Photo"]), ...markerAmenities, ...listed]);

  const pois = project.scenes.flatMap((s) => (s.markers ?? []).filter((m) => ["landmarks", "malls", "mosques", "schools", "health"].includes(m.category)).map((m) => [fill(m.label), fill(project.markerCategories?.[m.category]?.label ?? m.category), fill("")]));
  const nearbyRows = (project.nearby ?? []).map((n) => [fill(n.label), fill(n.category), fill(n.distance)]);
  const nearby = table("Nearby", [9, 4, 4], [head(["Place", "Category", "Distance / time"]), ...nearbyRows, ...pois]);

  const plans = table("Payment plans", [6, 6, 10], [
    head(["Plan", "Instalment", "Value"]),
    ...(project.paymentPlans ?? []).flatMap((p) => p.steps.map((st) => [fill(p.name), fill(st.label), fill(st.value)])),
    [fill(""), fill(""), fill("")],
  ]);

  const assetSheet = table("Assets", [10, 3, 3, 3, 3, 9, 14], [
    head(["File (save here)", "Folder", "Type", "Size (px)", "Status", "Used by", "What to supply"]),
    ...assets.map((a) => [a.file, a.folder, a.type, a.size, { v: a.status, s: a.status === "supplied" ? "tx" : "in" }, a.usedBy, a.spec]),
  ]);

  const sheets = [readme, projectSheet, buildings, units, amenities, nearby, plans, assetSheet];
  writeWorkbook(path.join(outDir, "data-request.xlsx"), sheets, slug);
}

/** Sheets (from `table`) → an .xlsx at `file`, via flat ODS and LibreOffice
 *  (formulas are computed on the way). Without LibreOffice the .fods is kept. */
export function writeWorkbook(file, sheets, what = path.basename(file)) {
  const cellStyle = (name, bg, extra = "") => `<style:style style:name="${name}" style:family="table-cell"><style:table-cell-properties fo:wrap-option="wrap" style:vertical-align="top"${bg ? ` fo:background-color="${bg}"` : ""} fo:border="0.5pt solid #d4d4d8"/><style:text-properties style:font-name="Arial" fo:font-size="10pt"${extra}/></style:style>`;
  const fods = `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" office:version="1.2" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial"/></office:font-face-decls>
<office:automatic-styles>
${cellStyle("tx", "")}${cellStyle("in", "#fff4b0")}${cellStyle("hd", "#1f2937", ' fo:color="#ffffff" fo:font-weight="bold"')}
<style:style style:name="ti" style:family="table-cell"><style:text-properties style:font-name="Arial" fo:font-size="14pt" fo:font-weight="bold"/></style:style>
${sheets.map((s) => s.styles).join("")}
</office:automatic-styles>
<office:body><office:spreadsheet>${sheets.map((s) => s.xml).join("")}</office:spreadsheet></office:body></office:document>`;

  const outDir = path.dirname(file);
  const src = path.join(outDir, `${path.basename(file, ".xlsx")}.fods`);
  fs.writeFileSync(src, fods);
  try {
    execFileSync("soffice", ["--headless", "--convert-to", "xlsx", "--outdir", outDir, src], { stdio: "ignore", timeout: 120_000 });
    fs.rmSync(src);
  } catch {
    console.warn(`⚠ ${what}: LibreOffice (soffice) not available: kept ${path.relative(process.cwd(), src)} (opens in Excel / LibreOffice)`);
  }
}

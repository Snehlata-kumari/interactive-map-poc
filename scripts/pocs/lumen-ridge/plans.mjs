/**
 * Real typical floor plans (The World's New York Apartment House Album,
 * c. 1910, NYPL Digital Collections, public domain), one per tower. Each
 * plate tints its apartments pink or cream; trace.mjs outlines them from a
 * seed point inside each.
 *
 * `crop`: the floor plate in the scan's px. `width`: metres across the crop
 * (from a room's printed size). `units`: in façade order, front side first
 * (the street front, seen on the façade views), each with its seed (% of the
 * crop), its letter on the plate and its bedrooms ("chambers") as printed.
 */
export const PLANS = {
  // George & Edward Blum, Broadway & W 113th St: apartments A–F.
  forrest: {
    source: "p-forrest", name: "Forrest Chambers", crop: { left: 250, top: 900, width: 4450, height: 2780 }, width: 51.5,
    units: [
      { plate: "C", at: [23.4, 88.7], beds: 2, side: "front" },
      { plate: "D", at: [47.9, 88.7], beds: 2, side: "front" },
      { plate: "E", at: [75.4, 60.6], beds: 2, side: "front" },
      { plate: "F", at: [87.6, 14.1], beds: 4, side: "back" },
      { plate: "B", at: [23.4, 60.6], beds: 2, side: "back" },
      { plate: "A", at: [31.1, 21.4], beds: 3, side: "back" },
    ],
  },
  // Broadway & W 108th St: apartments A–E.
  manchester: {
    source: "p-manchester", name: "The Manchester", crop: { left: 971, top: 686, width: 2888, height: 3286 }, width: 44.3,
    units: [
      { plate: "B", at: [36.5, 90.8], beds: 3, side: "front" },
      { plate: "A", at: [49.5, 90.8], beds: 3, side: "front" },
      { plate: "C", at: [73.3, 43.8], beds: 2, side: "front" },
      { plate: "D", at: [86.3, 20.9], beds: 3, side: "back" },
      { plate: "E", at: [16.3, 27.1], beds: 2, side: "back" },
    ],
  },
  // Apartments A–D around a court.
  clearfield: {
    source: "p-clearfield", name: "The Clearfield", crop: { left: 563, top: 665, width: 3786, height: 3308 }, width: 38.2,
    units: [
      { plate: "D", at: [10.4, 90.2], beds: 3, side: "front" },
      { plate: "A", at: [91.4, 91.2], beds: 4, side: "front" },
      { plate: "C", at: [37.4, 57.2], beds: 2, side: "front" },
      { plate: "B", at: [90.5, 44.8], beds: 4, side: "front" },
    ],
  },
  // Riverside Drive: six apartments, two wings.
  onondaga: {
    source: "p-onondaga", name: "The Onondaga", crop: { left: 555, top: 711, width: 3972, height: 3191 }, width: 39.2,
    units: [
      { plate: "1", at: [9.6, 12.5], beds: 2, side: "front" },
      { plate: "2", at: [14.8, 36.4], beds: 1, side: "front" },
      { plate: "3", at: [24.5, 69.0], beds: 1, side: "front" },
      { plate: "4", at: [27.9, 87.5], beds: 2, side: "back" },
      { plate: "5", at: [81.2, 12.5], beds: 2, side: "back" },
      { plate: "6", at: [93.4, 12.5], beds: 2, side: "back" },
    ],
  },
};

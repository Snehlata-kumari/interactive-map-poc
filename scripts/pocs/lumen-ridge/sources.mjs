/**
 * The stock files Lumen Ridge is built from, all free to use: Pexels licence
 * (https://www.pexels.com/license/), CC0 (Poly Haven), public domain (NASA, NYPL floor plans) or the Pixabay content
 * licence (https://pixabay.com/service/license-summary/), except `local` files
 * supplied by the team. build.mjs downloads
 * any that are missing into the cache folder; CREDITS.md is written from this list.
 */
const px = (id, w) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg${w ? `?auto=compress&cs=tinysrgb&w=${w}` : ""}`;
const pv = (id, file) => `https://videos.pexels.com/video-files/${id}/${file}.mp4`;
const ph = (name) => `https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${name}.jpg`;
const PEXELS = "Pexels licence", CC0 = "CC0 (Poly Haven)", PIXABAY = "Pixabay content licence", PD = "Public domain (NASA)";
const NYPL = "Public domain (NYPL Digital Collections)";
/** A Wikimedia Commons scan of an NYPL plate: [file name, md5 path]. */
const commons = ([file, hash]) => { const f = encodeURIComponent(file.replaceAll(" ", "_")); return { url: `https://upload.wikimedia.org/wikipedia/commons/${hash}/${f}`, page: `https://commons.wikimedia.org/wiki/File:${f}` }; };

export const SOURCES = {
  world: { url: "https://upload.wikimedia.org/wikipedia/commons/8/8f/Whole_world_-_land_and_oceans_12000.jpg", page: "https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg", what: "NASA Blue Marble: the whole world (world map)", licence: PD },
  district: { url: px(26599716), page: "https://www.pexels.com/photo/26599716/", what: "Row of residential towers on a hillside (district view)", licence: PEXELS },
  city: { local: "assets/city.webp", page: "Supplied by the project team (Downloads/dubai-city.webp)", what: "Aerial city view (city scene, waterfront Towers A–E)", licence: "To confirm before any public use" },
  "city-night": { local: "assets/city-night.webp", page: "Supplied by the project team (Downloads/dubai-city-night-view.webp)", what: "Aerial city view at night (Night View of the city scene)", licence: "To confirm before any public use" },
  "abu-dhabi": { local: "assets/abu-dhabi.webp", page: "Supplied by the project team (Downloads/Abu-dhabi.jpeg)", what: "Road map of Abu Dhabi (region scene; its \"A\" pin opens Palm Beach)", licence: "To confirm before any public use" },
  "city-2": { local: "assets/city-2.webp", page: "Supplied by the project team (Downloads/thanzi-thanzeer-UCdK13ut424-unsplash.jpg: Thanzi Thanzeer on Unsplash)", what: "Aerial city view from above (Day View 2 of the city scene)", licence: "Unsplash licence (to confirm)" },
  "g-living-1": { url: px(6920439, 2400), page: "https://www.pexels.com/photo/6920439/", what: "Living room", licence: PEXELS },
  "g-living-2": { url: px(6585598, 2400), page: "https://www.pexels.com/photo/6585598/", what: "Living and dining", licence: PEXELS },
  "g-living-3": { url: px(19239905, 2400), page: "https://www.pexels.com/photo/19239905/", what: "Living room", licence: PEXELS },
  "g-bedroom-1": { url: px(6934170, 2400), page: "https://www.pexels.com/photo/6934170/", what: "Bedroom", licence: PEXELS },
  "g-bedroom-2": { url: px(7147299, 2400), page: "https://www.pexels.com/photo/7147299/", what: "Bedroom", licence: PEXELS },
  "g-bedroom-3": { url: px(6782479, 2400), page: "https://www.pexels.com/photo/6782479/", what: "Bedroom with desk", licence: PEXELS },
  "g-kitchen-1": { url: px(7214336, 2400), page: "https://www.pexels.com/photo/7214336/", what: "Kitchen", licence: PEXELS },
  "g-kitchen-2": { url: px(7166942, 2400), page: "https://www.pexels.com/photo/7166942/", what: "Kitchen and dining", licence: PEXELS },
  "g-pool": { url: px(36877062, 2400), page: "https://www.pexels.com/photo/36877062/", what: "Rooftop pool", licence: PEXELS },
  "g-pool-2": { url: px(15088502, 2400), page: "https://www.pexels.com/photo/15088502/", what: "Rooftop pool", licence: PEXELS },
  "g-lobby": { url: px(6758531, 2400), page: "https://www.pexels.com/photo/6758531/", what: "Lobby", licence: PEXELS },
  "g-gym": { url: px(17227607, 2400), page: "https://www.pexels.com/photo/17227607/", what: "Gym", licence: PEXELS },
  "v-towers": { url: pv(34630602, "14676857_1920_1080_60fps"), page: "https://www.pexels.com/video/34630602/", what: "Film: apartment towers", licence: PEXELS, video: true },
  "v-balconies": { url: pv(34796816, "14753454_1920_1080_60fps"), page: "https://www.pexels.com/video/34796816/", what: "Film: façade with balconies", licence: PEXELS, video: true },
  "v-tower-b": { local: "assets/tower-b.mp4", page: "Supplied by the project team (Downloads/dubai-city-tower-b.mp4)", what: "Film: waterfront tower (Tower B, front view)", licence: "To confirm before any public use", video: true },
  "v-tower-c": { local: "assets/tower-c.mp4", page: "Supplied by the project team (Downloads/dubai-city-tower-c.mp4)", what: "Film: waterfront tower (Tower C, front view)", licence: "To confirm before any public use", video: true },
  "v-aerial": { url: pv(36870144, "15620068_1920_1080_60fps"), page: "https://www.pexels.com/video/36870144/", what: "Film: apartment building from the air", licence: PEXELS, video: true },
  "f-a1": { url: pv(41271627, "17682869_2560_1440_25fps"), page: "https://www.pexels.com/video/41271627/", what: "Façade film: Tower A, view 1", licence: PEXELS, video: true },
  "f-a2": { url: pv(41271648, "17682769_2560_1440_25fps"), page: "https://www.pexels.com/video/41271648/", what: "Façade film: Tower A, view 2", licence: PEXELS, video: true },
  "f-d1": { url: pv(38764263, "16470104_1920_1080_25fps"), page: "https://www.pexels.com/video/38764263/", what: "Façade film: Tower D, view 1", licence: PEXELS, video: true },
  "f-d2": { url: pv(14876812, "14876812-hd_1920_1080_60fps"), page: "https://www.pexels.com/video/14876812/", what: "Façade film: Tower D, view 2", licence: PEXELS, video: true },
  "f-e1": { url: pv(9431584, "9431584-hd_1920_1080_25fps"), page: "https://www.pexels.com/video/9431584/", what: "Façade film: Tower E, view 1 (night)", licence: PEXELS, video: true },
  "f-e2": { url: pv(31083149, "13282167_2560_1440_30fps"), page: "https://www.pexels.com/video/31083149/", what: "Façade film: Tower E, view 2 (sunset)", licence: PEXELS, video: true },
  "a-birds": { url: "https://cdn.pixabay.com/audio/2022/03/14/audio_d2ce19c677.mp3", page: "https://pixabay.com/sound-effects/city-morning-birds-urban-city-ambience-field-recording-60356/", what: "Ambient sound: morning birds", licence: PIXABAY, ext: "mp3" },
  "a-park": { url: "https://cdn.pixabay.com/audio/2023/02/16/audio_6c481f909b.mp3", page: "https://pixabay.com/sound-effects/city-ambiance-quiet-city-park-1-139451/", what: "Ambient sound: quiet city park", licence: PIXABAY, ext: "mp3" },
  "p-forrest": { ...commons(["Typical floor plan of Forrest Chambers (NYPL b11389518-417240).jpg", "a/ad"]), what: "Floor plan: Forrest Chambers, New York (Tower C)", licence: NYPL },
  "p-manchester": { ...commons(["Typical floor plan of The Manchester (NYPL b11389518-417254).jpg", "c/c4"]), what: "Floor plan: The Manchester, New York (Tower A)", licence: NYPL },
  "p-clearfield": { ...commons(["Typical floor plan of the Clearfield (NYPL b11389518-417242).jpg", "a/ac"]), what: "Floor plan: The Clearfield, New York (Towers D, E)", licence: NYPL },
  "p-onondaga": { ...commons(["Typical floor plan of The Onondaga (NYPL b11389518-417272).jpg", "b/bf"]), what: "Floor plan: The Onondaga, New York (Tower B)", licence: NYPL },
  "vr-entrance": { url: ph("small_empty_house"), page: "https://polyhaven.com/a/small_empty_house", what: "360°: entrance hall", licence: CC0 },
  "vr-kitchen": { url: ph("kiara_interior"), page: "https://polyhaven.com/a/kiara_interior", what: "360°: kitchen", licence: CC0 },
  "vr-living": { url: ph("brown_photostudio_03"), page: "https://polyhaven.com/a/brown_photostudio_03", what: "360°: living & dining room", licence: CC0 },
  "vr-master": { url: ph("relax_inn_seaview_suite"), page: "https://polyhaven.com/a/relax_inn_seaview_suite", what: "360°: master bedroom", licence: CC0 },
  "vr-bedroom": { url: ph("hotel_room"), page: "https://polyhaven.com/a/hotel_room", what: "360°: bedroom", licence: CC0 },
  "vr-bathroom": { url: ph("modern_bathroom"), page: "https://polyhaven.com/a/modern_bathroom", what: "360°: bathroom", licence: CC0 },
  "vr-terrace": { url: ph("veranda"), page: "https://polyhaven.com/a/veranda", what: "360°: balcony", licence: CC0 },
};

/** Local files (`local`, next to this script) are used in place; the rest are downloaded. */
export const fileOf = (key) => `${key}.${SOURCES[key].ext ?? (SOURCES[key].video ? "mp4" : "jpg")}`;

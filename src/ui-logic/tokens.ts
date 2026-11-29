// Mirror of the colour tokens in src/app/globals.css, used only by the contrast tests.
// Components never import this file.

export const COLORS = {
  dusk: "#231F38",
  soil: "#15121D",
  panel: "#1C1928",
  grave: "#2D2A3D",
  limestone: "#CBCEC4",
  stoneInk: "#26252E",
  lamp: "#F2B45E",
  zobo: "#B3265A",
  zoboText: "#F29DB8",
  moss: "#5E7A5B",
  fog: "#A9AEC4",
} as const;

export const TEXT_PAIRS: ReadonlyArray<{ name: string; fg: string; bg: string }> = [
  { name: "limestone on dusk", fg: COLORS.limestone, bg: COLORS.dusk },
  { name: "limestone on soil", fg: COLORS.limestone, bg: COLORS.soil },
  { name: "limestone on panel", fg: COLORS.limestone, bg: COLORS.panel },
  { name: "limestone on grave", fg: COLORS.limestone, bg: COLORS.grave },
  { name: "fog on dusk", fg: COLORS.fog, bg: COLORS.dusk },
  { name: "fog on soil", fg: COLORS.fog, bg: COLORS.soil },
  { name: "fog on panel", fg: COLORS.fog, bg: COLORS.panel },
  { name: "fog on grave", fg: COLORS.fog, bg: COLORS.grave },
  { name: "lamp on dusk", fg: COLORS.lamp, bg: COLORS.dusk },
  { name: "lamp on soil", fg: COLORS.lamp, bg: COLORS.soil },
  { name: "lamp on panel", fg: COLORS.lamp, bg: COLORS.panel },
  { name: "lamp on grave", fg: COLORS.lamp, bg: COLORS.grave },
  { name: "stone-ink on limestone", fg: COLORS.stoneInk, bg: COLORS.limestone },
  { name: "zobo-text on dusk", fg: COLORS.zoboText, bg: COLORS.dusk },
  { name: "zobo-text on soil", fg: COLORS.zoboText, bg: COLORS.soil },
  { name: "zobo-text on panel", fg: COLORS.zoboText, bg: COLORS.panel },
  { name: "zobo-text on grave", fg: COLORS.zoboText, bg: COLORS.grave },
];

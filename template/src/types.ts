/** Everything a clip needs. All times are SECONDS in the footage's own clock. */
export type Mark = "circle" | "underline" | "highlight";
export type Note = { t: string; at: number; mark?: Mark; markAt?: number };
export type Focus = { cx: number; cy: number; zoom: number };
export type Beat = {
  /** hook = big headline over the face · tall = footage big + notes in the header · note = footage on top, notes below
   *  sheet = freeze frame of the footage (stillAt) with labels · fold = the summary sheet unfolds · end = closing card */
  type: "hook" | "tall" | "note" | "sheet" | "fold" | "end" | "scene";
  /** type "scene": the name of a component in src/scenes.tsx */
  scene?: string;
  /** type "scene": sounds, seconds from the start of the clip */
  sounds?: { at: number; kind: "tap" | "paper" | "crunch" | "write" }[];
  from: number;
  to: number;
  title?: string;
  notes?: Note[];
  /** which part of the footage to show: centre (0…1) and zoom (1 = as wide as the panel) */
  focus?: Focus;
  /** true when the caption would cover the thing being shown — then write the words as notes */
  hideCaptions?: boolean;
  /** sheet: footage time to freeze */
  stillAt?: number;
  /** sheet: labels pinned on the picture, x / y in 0…1 of the panel */
  pins?: { t: string; at: number; x: number; y: number; side: "left" | "right" }[];
};
export type Caption = { s: number; e: number; t: string; hi?: string };
export type Project = {
  title: string;
  credit: string;
  /** false when the footage has no sound */
  voice?: boolean;
  /** leave out when there is no footage (clip made from a topic) */
  video?: { width: number; height: number };
  /** "paper" (default) or "free" = the Backdrop of src/scenes.tsx */
  look?: "paper" | "free";
  /** clip made from a topic: false until a pharmacist has read the script — a draft label stays on the picture */
  approved?: boolean;
  /** who read the script and the date; without both, the draft label stays on */
  approvedBy?: string;
  approvedOn?: string;
  sources?: string[];
  /** where the footage stops; after it the last frame holds under the end card */
  footageEnd: number;
  duration: number;
  theme: { paper: string; ink: string; pencil: string; accent: string };
  cover: { lines: string[]; stillAt?: number; focus?: Focus };
  captions: Caption[];
  beats: Beat[];
};

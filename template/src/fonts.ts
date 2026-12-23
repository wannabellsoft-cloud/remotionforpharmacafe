import { loadFont as mali } from "@remotion/google-fonts/Mali";
import { loadFont as sriracha } from "@remotion/google-fonts/Sriracha";
import { loadFont as anuphan } from "@remotion/google-fonts/Anuphan";
import { loadFont as mitr } from "@remotion/google-fonts/Mitr";
import { loadFont as chakra } from "@remotion/google-fonts/ChakraPetch";

const o = <W extends string>(weights: W[]) => ({ weights, subsets: ["thai", "latin"] as ("thai" | "latin")[] });
/** headline: rounded Thai handwriting · hand: quick pencil notes · body: captions */
const h = mali("normal", o(["700"])), s = sriracha("normal", o(["400"])), b = anuphan("normal", o(["600", "700"])), m = mitr("normal", o(["600"])), c = chakra("normal", o(["700"]));
export const HEAD = h.fontFamily;
export const HAND = s.fontFamily;
export const BODY = b.fontFamily;
/** for designed scenes: SOFT = round and friendly (weight 600), TECH = square, for data (weight 700) */
export const SOFT = m.fontFamily;
export const TECH = c.fontFamily;
/** text is measured, so nothing may be laid out before the fonts are in */
export const fontsReady = Promise.all([h, s, b, m, c].map((x) => x.waitUntilDone()));

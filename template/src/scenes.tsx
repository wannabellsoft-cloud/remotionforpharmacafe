/** Scenes designed for THIS clip. Paper-only clips leave it empty; see scenes.example.tsx for a finished set. */
import type { Scene } from "./blocks";
export const SCENES: Record<string, Scene> = {};
/** Behind every scene when project.json has "look": "free" */
export const Backdrop: Scene = () => null;
/** The cover when the clip has no footage */
export const CoverScene: Scene = () => null;

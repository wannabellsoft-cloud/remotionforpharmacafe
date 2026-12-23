import React from "react";
import { Composition } from "remotion";
import project from "../project.json";
import { Clip, Cover } from "./Clip";
import type { Project } from "./types";

const p = project as unknown as Project;
export const Root = () => (
  <>
    <Composition id="Clip" component={Clip} durationInFrames={Math.round(p.duration * 30)} fps={30} width={1080} height={1920} defaultProps={{ p }} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ p }} />
  </>
);

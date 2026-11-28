import React from "react";
import { AbsoluteFill } from "remotion";
import { Scene1Why } from "./scenes/Scene1Why";
import { Scene2Store } from "./scenes/Scene2Store";
import { Scene3GlanceOpens } from "./scenes/Scene3GlanceOpens";
import { Scene4DraftFeeling } from "./scenes/Scene4DraftFeeling";
import { Scene5SendAsk } from "./scenes/Scene5SendAsk";
import { Scene6Done } from "./scenes/Scene6Done";
import { FPS, WIDTH, HEIGHT, TOTAL_FRAMES } from "./scenes/timing";
import { theme } from "./theme";

export { FPS as GLANCE_FPS, WIDTH as GLANCE_WIDTH, HEIGHT as GLANCE_HEIGHT, TOTAL_FRAMES as GLANCE_DURATION };

/**
 * The Glance launch video: one <Sequence> per scene, each in its own file
 * under src/scenes/. 1920×1080, 30 fps, 1140 frames (38 s).
 */
export const Glance: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: theme.paper }}>
      <Scene1Why />
      <Scene2Store />
      <Scene3GlanceOpens />
      <Scene4DraftFeeling />
      <Scene5SendAsk />
      <Scene6Done />
    </AbsoluteFill>
  );
};

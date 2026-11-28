import { Composition } from "remotion";
import { Glance, GLANCE_FPS, GLANCE_HEIGHT, GLANCE_WIDTH, GLANCE_DURATION } from "./Glance";
import { GlanceV2, V2_FPS, V2_HEIGHT, V2_WIDTH, V2_DURATION } from "./v2/GlanceV2";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="Glance"
        component={Glance}
        durationInFrames={GLANCE_DURATION}
        fps={GLANCE_FPS}
        width={GLANCE_WIDTH}
        height={GLANCE_HEIGHT}
      />
      <Composition
        id="GlanceV2"
        component={GlanceV2}
        durationInFrames={V2_DURATION}
        fps={V2_FPS}
        width={V2_WIDTH}
        height={V2_HEIGHT}
      />
    </>
  );
};

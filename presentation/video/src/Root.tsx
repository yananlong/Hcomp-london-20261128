import { Composition } from "remotion";
import { Glance, GLANCE_FPS, GLANCE_HEIGHT, GLANCE_WIDTH, GLANCE_DURATION } from "./Glance";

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
    </>
  );
};

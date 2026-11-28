import path from "path";
import { Config } from "@remotion/cli/config";

Config.setConcurrency(4);
Config.setOverwriteOutput(true);
Config.setVideoImageFormat("png");
Config.setCodec("h264");

// glance-ui (the design system) is used straight from packages/glance-ui/src,
// the same targets as drafts/glance-demo/vite.config.js. process.cwd() is the Remotion
// project dir (presentation/video); __dirname is not, the config is compiled inside
// @remotion's own dist folder.
const GLANCE_UI = path.resolve(process.cwd(), "../../packages/glance-ui/src");
Config.overrideWebpackConfig((config) => {
  config.resolve = config.resolve ?? {};
  config.resolve.alias = {
    ...(config.resolve.alias ?? {}),
    "glance-ui$": path.join(GLANCE_UI, "index.js"),
    "glance-ui/glance.css": path.join(GLANCE_UI, "glance.css"),
    "glance-ui/overlay.css": path.join(GLANCE_UI, "overlay.css"),
    "glance-ui/shell.css": path.join(GLANCE_UI, "shell.css"),
  };
  return config;
});

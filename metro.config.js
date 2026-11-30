const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// The published web export cannot serve files below a `node_modules` directory. Keep the
// development server and native exports on Expo's default asset URLs.
if (process.env.MORROW_WEB_EXPORT === "1") {
  config.transformer.assetPlugins = [
    ...(config.transformer.assetPlugins ?? []),
    path.join(__dirname, "scripts/metro-web-asset-paths.js"),
  ];
}

module.exports = withNativeWind(config, {
  input: "./global.css",
});

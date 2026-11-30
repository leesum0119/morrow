import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type AssetData = { httpServerLocation: string; name: string };
type WebAssetPathsPlugin = ((assetData: AssetData) => AssetData) & {
  toStaticAssetLocation: (location: string) => string;
};

const require = createRequire(import.meta.url);
const webAssetPathsPlugin = require("../scripts/metro-web-asset-paths.js") as WebAssetPathsPlugin;

describe("web export asset paths", () => {
  it("moves package assets out of node_modules", () => {
    expect(
      webAssetPathsPlugin.toStaticAssetLocation(
        "/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts",
      ),
    ).toBe("/assets/vendor/_expo/vector-icons/build/vendor/react-native-vector-icons/Fonts");
  });

  it("keeps the export path query used by Expo", () => {
    expect(
      webAssetPathsPlugin.toStaticAssetLocation(
        "/assets?export_path=/assets/node_modules/expo-router/assets",
      ),
    ).toBe("/assets?export_path=/assets/vendor/expo-router/assets");
  });

  it("does not change project assets", () => {
    const assetData = { httpServerLocation: "/assets/assets/images", name: "icon" };
    expect(webAssetPathsPlugin(assetData)).toBe(assetData);
  });
});

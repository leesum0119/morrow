/**
 * Metro asset-data plugin used only for the published web export.
 *
 * Expo writes package assets, such as the MaterialIcons font, to `assets/node_modules/...`.
 * Static hosting uploads skip directories named `node_modules`, which leaves those URLs as 404s.
 * Rewriting `httpServerLocation` moves both the emitted file and every bundle reference to
 * `assets/vendor/...`, so bundle content hashes change together with the references.
 */
const NODE_MODULES_SEGMENT = /\/node_modules\//g;
const SCOPED_PACKAGE_SEGMENT = /\/@/g;

function toStaticAssetLocation(location) {
  if (typeof location !== "string" || !location.includes("/node_modules/")) {
    return location;
  }

  return location.replace(NODE_MODULES_SEGMENT, "/vendor/").replace(SCOPED_PACKAGE_SEGMENT, "/_");
}

function webAssetPathsPlugin(assetData) {
  const httpServerLocation = toStaticAssetLocation(assetData.httpServerLocation);
  if (httpServerLocation === assetData.httpServerLocation) {
    return assetData;
  }

  return { ...assetData, httpServerLocation };
}

module.exports = webAssetPathsPlugin;
module.exports.toStaticAssetLocation = toStaticAssetLocation;

import express, { type Express } from "express";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type WebPublicConfig = {
  appId: string;
  oauthPortalUrl: string;
  oauthServerUrl: string;
};

type ProductionWebOptions = {
  rootDir?: string;
  publicConfig?: WebPublicConfig;
};

/** Build only an explicit browser-safe allowlist. Never serialize process.env. */
function getPublicConfig(config?: WebPublicConfig): WebPublicConfig {
  return {
    appId: config?.appId ?? process.env.MANUS_PROJECT_ID ?? process.env.VITE_APP_ID ?? "",
    oauthPortalUrl:
      config?.oauthPortalUrl ?? process.env.MANUS_OAUTH_PORTAL_URL ?? process.env.VITE_OAUTH_PORTAL_URL ?? "",
    oauthServerUrl:
      config?.oauthServerUrl ?? process.env.MANUS_OAUTH_API_URL ?? process.env.OAUTH_SERVER_URL ?? "",
  };
}

/**
 * Container publication must work without the separate static gateway. Called in production
 * after all API routes so a missing static route table cannot leave only the API online.
 */
export function registerProductionWeb(app: Express, options: ProductionWebOptions = {}): void {
  const rootDir = path.resolve(options.rootDir ?? path.join(process.cwd(), "dist/web"));
  const indexPath = path.join(rootDir, "index.html");
  if (!existsSync(indexPath)) {
    throw new Error(`Production web output is missing: ${indexPath}. Run pnpm build:web.`);
  }

  const publicJson = JSON.stringify(getPublicConfig(options.publicConfig))
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const originalHtml = readFileSync(indexPath, "utf8");
  if (!originalHtml.includes("</head>")) {
    throw new Error("Production web index.html has no closing head tag");
  }
  const html = originalHtml.replace(
    "</head>",
    `<script id="morrow-public-config">window.__MORROW_PUBLIC_CONFIG__=${publicJson};</script></head>`,
  );

  // API handlers registered above win. Unknown API paths must never return the SPA shell.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  const sendApp = (_req: express.Request, res: express.Response) => {
    res.setHeader("Cache-Control", "no-store");
    res.type("html").send(html);
  };
  // Prevent express.static from bypassing runtime public configuration for /index.html.
  app.get(["/", "/index.html"], sendApp);
  app.use(
    express.static(rootDir, {
      index: false,
      dotfiles: "deny",
      redirect: false,
      setHeaders(res, filePath) {
        const hashedAsset = /\.[a-f0-9]{24,}\./i.test(path.basename(filePath));
        res.setHeader("Cache-Control", hashedAsset ? "public, max-age=31536000, immutable" : "no-cache");
      },
    }),
  );

  app.get("*", (req, res) => {
    const isAsset = req.path.startsWith("/assets/") || req.path.startsWith("/_expo/");
    const hasFileExtension = path.extname(req.path) !== "";
    if (isAsset || hasFileExtension || !req.accepts("html")) {
      res.status(404).type("text").send("Not found");
      return;
    }
    sendApp(req, res);
  });
}

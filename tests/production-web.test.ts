import express, { type Express } from "express";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerProductionWeb } from "../server/_core/web";

const publicConfig = {
  appId: "morrow-test-app",
  oauthPortalUrl: "https://oauth.example.test/portal",
  oauthServerUrl: "https://oauth.example.test/server",
};
const htmlFixture =
  '<!DOCTYPE html><html><head><title>Morrow fixture</title></head><body><div id="root">Morrow fixture</div></body></html>';
const fontFixture = Buffer.from([0x00, 0x01, 0x00, 0x00, 0x74, 0x74, 0x66, 0xff]);
const fixtureDirectories: string[] = [];
const fixtureServers: Server[] = [];

afterEach(async () => {
  vi.unstubAllEnvs();
  try {
    await Promise.all(
      fixtureServers.splice(0).map(
        (server) =>
          new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
            // Built-in fetch can retain keep-alive sockets between requests.
            server.closeAllConnections();
          }),
      ),
    );
  } finally {
    await Promise.all(
      fixtureDirectories.splice(0).map((directory) =>
        rm(directory, { recursive: true, force: true }),
      ),
    );
  }
});

async function createFixture(withIndex = true): Promise<string> {
  const rootDir = await mkdtemp(path.join(tmpdir(), "morrow-production-web-"));
  fixtureDirectories.push(rootDir);
  await mkdir(path.join(rootDir, "assets", "vendor"), { recursive: true });
  await writeFile(path.join(rootDir, "assets", "vendor", "icon.ttf"), fontFixture);
  if (withIndex) await writeFile(path.join(rootDir, "index.html"), htmlFixture);
  return rootDir;
}

async function listen(app: Express): Promise<string> {
  const server = createServer(app);
  fixtureServers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing test port");
  return `http://127.0.0.1:${address.port}`;
}

async function startFixture(): Promise<string> {
  const app = express();
  registerProductionWeb(app, { rootDir: await createFixture(), publicConfig });
  return listen(app);
}

function readInjectedConfig(html: string): unknown {
  const assignment = html.match(
    /window\.__MORROW_PUBLIC_CONFIG__\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/,
  );
  expect(assignment, "HTML must contain the public runtime config script").not.toBeNull();
  return JSON.parse(assignment![1]);
}

describe("production web serving", () => {
  it.each(["/", "/learn"])(
    "serves the SPA and injected public config at %s without caching HTML",
    async (route) => {
      const base = await startFixture();
      const response = await fetch(`${base}${route}`);
      const html = await response.text();

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toMatch(/^text\/html(?:;|$)/i);
      expect(response.headers.get("cache-control")).toMatch(/\bno-store\b/i);
      expect(html).toContain('<div id="root">Morrow fixture</div>');
      expect(readInjectedConfig(html)).toEqual(publicConfig);
    },
  );

  it("serves nested font assets with their original bytes and a font MIME type", async () => {
    const base = await startFixture();
    const response = await fetch(`${base}/assets/vendor/icon.ttf`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(
      /^(?:font\/ttf|application\/(?:x-font-ttf|font-sfnt))(?:;|$)/i,
    );
    expect(Buffer.from(await response.arrayBuffer())).toEqual(fontFixture);
  });

  it.each([
    "/assets/vendor/missing.ttf",
    "/assets/missing",
    "/_expo/static/js/web/missing.js",
    "/_expo/missing",
    "/unknown.js",
  ])("returns 404, not the SPA, for missing asset/file %s", async (route) => {
    const base = await startFixture();
    const response = await fetch(`${base}${route}`);
    const body = await response.text();

    expect(response.status).toBe(404);
    expect(body).not.toContain("Morrow fixture");
    expect(body).not.toContain("window.__MORROW_PUBLIC_CONFIG__");
    expect(body).not.toMatch(/<!doctype html|<html\b/i);
  });

  it("returns a JSON 404 rather than the SPA for an unknown API route", async () => {
    const base = await startFixture();
    const response = await fetch(`${base}/api/foo`);

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toMatch(/^application\/json(?:;|$)/i);
    const body = await response.json();
    expect(body).toBeTypeOf("object");
    expect(body).not.toBeNull();
    expect(JSON.stringify(body)).not.toContain("Morrow fixture");
    expect(JSON.stringify(body)).not.toContain("window.__MORROW_PUBLIC_CONFIG__");
  });

  it("preserves an API handler registered before the production web middleware", async () => {
    const app = express();
    app.get("/api/foo", (_request, response) => {
      response.status(200).json({ source: "existing-api", ok: true });
    });
    registerProductionWeb(app, { rootDir: await createFixture(), publicConfig });
    const base = await listen(app);
    const response = await fetch(`${base}/api/foo`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^application\/json(?:;|$)/i);
    expect(await response.json()).toEqual({ source: "existing-api", ok: true });
  });

  it("fails immediately when the production output has no index.html", async () => {
    const rootDir = await createFixture(false);
    expect(() => registerProductionWeb(express(), { rootDir, publicConfig })).toThrow();
  });

  it("injects only public fields and escapes closing script tags in JSON", async () => {
    const secret = "private-jwt-secret-must-never-reach-html";
    vi.stubEnv("JWT_SECRET", secret);
    const configWithSecrets = {
      ...publicConfig,
      appId: "morrow-</script><script>alert(1)</script>",
      jwtSecret: secret,
      databaseUrl: "mysql://private-user:private-password@database.example.test/morrow",
    };
    const app = express();
    registerProductionWeb(app, {
      rootDir: await createFixture(),
      publicConfig: configWithSecrets,
    });
    const base = await listen(app);
    const response = await fetch(`${base}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(readInjectedConfig(html)).toEqual({
      ...publicConfig,
      appId: configWithSecrets.appId,
    });
    expect(html).not.toContain(secret);
    expect(html).not.toContain("jwtSecret");
    expect(html).not.toContain("databaseUrl");
    expect(html).not.toContain(configWithSecrets.databaseUrl);
    expect(html).not.toContain(configWithSecrets.appId);
    expect(html).toMatch(/\\u003[cC]\/script>/);
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});

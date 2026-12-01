import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const port = 4181;
const root = `http://127.0.0.1:${port}`;
const appUrl = `${root}/shici-open/`;
const server = createServer(async (request, response) => {
  try {
    const requestPath = new URL(request.url ?? "/", root).pathname;
    const relativePath = requestPath
      .replace(/^\/shici-open\/?/, "")
      .replace(/^\/+/, "");
    const file = path.resolve("dist", relativePath || "index.html");
    const distRoot = path.resolve("dist");
    const safeFile =
      file === distRoot || file.startsWith(`${distRoot}${path.sep}`)
        ? file
        : path.join(distRoot, "index.html");
    const body = await readFile(safeFile);
    response.writeHead(200, {
      "Content-Type": contentType(safeFile),
      "Cache-Control": "no-store"
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

try {
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }
  });
  const failed = [];
  page.on("response", (response) => {
    if (response.status() >= 400) {
      failed.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto(appUrl);
  await page.locator(".answer-choice").first().waitFor();
  const manifest = await (await page.request.get(`${appUrl}manifest.webmanifest`)).json();
  if (manifest.start_url !== "/shici-open/") {
    throw new Error(`Unexpected manifest start_url: ${manifest.start_url}`);
  }
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".answer-choice").first().waitFor();
  if (failed.length) {
    throw new Error(`Page loaded with failed requests:\n${failed.join("\n")}`);
  }
  await browser.close();
  console.log("GitHub Pages base-path and offline check passed.");
} finally {
  await new Promise((resolve) => server.close(resolve));
}

function contentType(file) {
  const extension = path.extname(file);
  return (
    {
      ".css": "text/css; charset=utf-8",
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".ttf": "font/ttf",
      ".webmanifest": "application/manifest+json"
    }[extension] ?? "application/octet-stream"
  );
}

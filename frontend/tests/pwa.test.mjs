import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
const serviceWorker = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
const entry = await readFile(new URL("../src/main.jsx", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("PWA manifest uses the MVP path as its own scope", () => {
  assert.equal(manifest.scope, "./"); assert.match(manifest.start_url, /^\.\//);
});
test("PWA opens without browser chrome", () => assert.equal(manifest.display, "standalone"));
test("PWA has Korean app identity and theme colors", () => {
  assert.equal(manifest.lang, "ko"); assert.equal(manifest.theme_color, "#f7f1e6"); assert.ok(manifest.name.includes("Structured Bloom"));
});
test("PWA exposes maskable PNG and vector icons", () => {
  assert.ok(manifest.icons.some((icon) => icon.type === "image/png" && icon.sizes === "1024x1024" && icon.purpose.includes("maskable")));
  assert.ok(manifest.icons.some((icon) => icon.type === "image/svg+xml"));
});
test("HTML connects manifest and mobile app metadata", () => {
  assert.match(html, /manifest\.webmanifest/); assert.match(html, /apple-mobile-web-app-capable/); assert.match(html, /apple-touch-icon/); assert.match(html, /theme-color/);
});
test("production entry registers the service worker only when supported", () => {
  assert.match(entry, /"serviceWorker" in navigator/); assert.match(entry, /import\.meta\.env\.PROD/); assert.match(entry, /\.\/sw\.js/);
});
test("service worker precaches the app shell and owns only same-origin GET requests", () => {
  assert.match(serviceWorker, /APP_SHELL/); assert.match(serviceWorker, /request\.method !== "GET"/); assert.match(serviceWorker, /requestUrl\.origin !== self\.location\.origin/);
});
test("service worker provides navigation fallback and removes old caches", () => {
  assert.match(serviceWorker, /request\.mode === "navigate"/); assert.match(serviceWorker, /caches\.match\("\.\/index\.html"\)/); assert.match(serviceWorker, /caches\.delete/);
});

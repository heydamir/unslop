import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "unslop", "scripts", "snapshot.mjs");
const USAGE = /usage: node snapshot\.mjs/;
const NO_BROWSER = /Playwright is not installed|Executable doesn't exist/;

const page = `<!doctype html><html><head><meta charset="utf-8">` + `<style>body{margin:0;background:#141415;color:#ededed}.card{padding:24px}</style>` + `</head><body><div class="card"><h1>Hello</h1></div></body></html>`;

const fixture = () => {
  const dir = mkdtempSync(join(tmpdir(), "unslop-snapshot-"));
  const file = join(dir, "page.html");
  writeFileSync(file, page);
  return { dir, file };
};

const run = (args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8", timeout: 60_000 });

// A run that needs a real browser: skip instead of failing when this
// machine has no Playwright or Chromium to launch. Returns true when it
// skipped, so the test must return right after calling it — t.skip() marks
// the test skipped but does not stop the test function.
const skipIfNoBrowser = (t, result) => {
  if (NO_BROWSER.test(result.stderr ?? "")) {
    t.skip("Playwright or Chromium is not installed here");
    return true;
  }
  return false;
};

const pngSize = (file) => {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

test("no arguments prints the usage and exits 1", () => {
  const result = run([]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, USAGE);
});

const badSizes = [
  ["--width=abc", "a non-number width"],
  ["--width=0", "a zero width"],
  ["--width=-5", "a negative width"],
  ["--width=1.5", "a fractional width"],
  ["--height=abc", "a non-number height"],
  ["--height=0", "a zero height"],
];

for (const [flag, label] of badSizes) {
  test(`${label} (${flag}) fails with a clear error, not a stack trace`, () => {
    const { file } = fixture();
    const result = run([`file://${file}`, "out.html", flag]);
    assert.equal(result.status, 1, `expected a fast failure, got status ${result.status}`);
    assert.match(result.stderr, /must be a whole number above 0/);
    assert.doesNotMatch(result.stderr, /browser\.newPage/);
  });
}

test("--width with no value fails with a clear error", () => {
  const { file } = fixture();
  const result = run([`file://${file}`, "out.html", "--width"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--width needs a value/);
});

test("a local file path is snapshotted, not rejected as an invalid URL", (t) => {
  const { dir, file } = fixture();
  const out = join(dir, "out.html");
  const result = run([file, out]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(out), "saved html is missing");
  assert.ok(existsSync(join(dir, "out.live.png")), "live screenshot is missing");
  assert.deepEqual(pngSize(join(dir, "out.live.png")), { width: 1440, height: 810 });
});

test("--width 800 in space form sets the viewport to 800 wide", (t) => {
  const { dir, file } = fixture();
  const out = join(dir, "out.html");
  const result = run([`file://${file}`, out, "--width", "800"]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /saved .*out\.html\n?$/);
  assert.doesNotMatch(result.stdout, /as 800/, "800 leaked into the pass label instead of the width");
  assert.deepEqual(pngSize(join(dir, "out.live.png")), { width: 800, height: 810 });
});

test("--width=800 in equals form still sets the viewport to 800 wide", (t) => {
  const { dir, file } = fixture();
  const out = join(dir, "out.html");
  const result = run([`file://${file}`, out, "--width=800"]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(pngSize(join(dir, "out.live.png")), { width: 800, height: 810 });
});

test("--height 600 in space form sets the viewport height", (t) => {
  const { dir, file } = fixture();
  const out = join(dir, "out.html");
  const result = run([`file://${file}`, out, "--height", "600"]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(pngSize(join(dir, "out.live.png")), { width: 1440, height: 600 });
});

test("a local file:// page keeps its external stylesheet", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "unslop-snapshot-"));
  writeFileSync(join(dir, "styles.css"), "body { background: red; }\nh1 { color: blue; }\n");
  const file = join(dir, "page.html");
  writeFileSync(
    file,
    `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="styles.css"></head>` +
      `<body><h1>Hello</h1></body></html>`,
  );
  const out = join(dir, "out.html");
  const result = run([file, out]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(out, "utf8");
  // The file:// sheet can't be fetched from inside the page, so the script
  // reads it from disk in Node and inlines it — the link itself goes away.
  assert.match(html, /body \{\s*background: red;\s*\}/);
  assert.match(html, /h1 \{\s*color: blue;\s*\}/);
  assert.doesNotMatch(html, /rel="stylesheet"/);
});

test("a stylesheet that can't be read anywhere keeps its link", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "unslop-snapshot-"));
  const file = join(dir, "page.html");
  writeFileSync(
    file,
    `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="missing.css"></head>` +
      `<body><h1>Hello</h1></body></html>`,
  );
  const out = join(dir, "out.html");
  const result = run([file, out]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(out, "utf8");
  // No text could be recovered for the sheet, so the link stays (pointing
  // at the original file) instead of the styles being dropped silently.
  assert.match(html, /<link rel="stylesheet" href="file:\/\/[^"]*missing\.css">/);
});

test("imported stylesheets are inlined in place, with their conditions", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "unslop-snapshot-"));
  const files = {
    "first.css": "h1 { color: red; }",
    "main.css": `/* @import "commented.css"; */ @import "css/nested.css"; @import url(print.css) layer(paper) supports(display: grid) print; @import "gone.css" screen; h1 { color: blue; }`,
    "css/nested.css": `@import "../main.css"; @import url('deep.css'); h1 { font-size: 77px; }`,
    "css/deep.css": "h1 { letter-spacing: 3px; }",
    "print.css": "h1 { color: green; }",
    "inline.css": "h1 { word-spacing: 5px; }",
    "commented.css": "h1 { color: pink; }",
    "page.html":
      `<!doctype html><html><head><link rel="stylesheet" href="first.css"><link rel="stylesheet" href="main.css">` +
      `<style>@import "inline.css";</style></head><body><h1>Hello</h1></body></html>`,
  };
  mkdirSync(join(dir, "css"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  const out = join(dir, "out.html");
  const result = run([join(dir, "page.html"), out]);
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(out, "utf8");
  const order = ["color: red", "letter-spacing: 3px", "font-size: 77px", "color: green", "color: blue", "word-spacing: 5px"].map((rule) => html.indexOf(rule));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), `rules missing or out of order: ${order}`);
  assert.match(html, /@media print \{\s*@supports \(display: grid\) \{\s*@layer paper \{\s*h1 \{ color: green; \}/);
  assert.doesNotMatch(html, /color: pink/);
  // An import that can't be read has to come first, or the browser ignores it.
  assert.match(html, /<style>@import url\("file:[^"]*gone\.css"\) screen;/);
});

test("a website can't pull a local file into the snapshot", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "unslop-snapshot-"));
  writeFileSync(join(dir, "secret.css"), "h1 { content: 'local secret'; }");
  const server = createServer((_, response) => {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(`<style>@import "${pathToFileURL(join(dir, "secret.css"))}";</style><h1>Hello</h1>`);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => server.close());
  const out = join(dir, "out.html");
  // Not spawnSync: that would block the server in this process.
  const result = await new Promise((done) =>
    execFile(process.execPath, [script, `http://127.0.0.1:${server.address().port}/`, out], { timeout: 60_000 }, (error, stdout, stderr) => done({ error, stderr })),
  );
  if (skipIfNoBrowser(t, result)) return;
  assert.equal(result.error, null, result.stderr);
  assert.doesNotMatch(readFileSync(out, "utf8"), /local secret/);
});

test("a local path that does not exist fails with a clear error, not a stack trace", () => {
  const { dir } = fixture();
  const result = run([join(dir, "missing.html"), "out.html"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /is not a file on disk or a URL/);
});

test("a folder is not taken for a page", () => {
  const { dir } = fixture();
  const result = run([dir, "out.html"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /is not a file on disk or a URL/);
});

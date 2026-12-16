import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const usage = "usage: node snapshot.mjs <url or local file> <out.html> [pass label] [--dark | --light] [--width 1440] [--height 810]";
const args = process.argv.slice(2);
const positionals = [];
let width = 1440;
let height = 810;
const size = (name, value) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    console.error(`--${name} must be a whole number above 0, got "${value}"`);
    process.exit(1);
  }
  return n;
};
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  const match = /^--(width|height)(?:=(.*))?$/.exec(arg);
  if (match) {
    const value = match[2] ?? args[++i];
    if (value === undefined || value.startsWith("--")) {
      console.error(`--${match[1]} needs a value, like --${match[1]} 1440`);
      process.exit(1);
    }
    if (match[1] === "width") width = size("width", value);
    else height = size("height", value);
  } else if (!arg.startsWith("--")) {
    positionals.push(arg);
  }
}
const [url, out, label] = positionals;
const scheme = args.includes("--dark") ? "dark" : args.includes("--light") ? "light" : "no-preference";
if (!url || !out) {
  console.error(usage);
  process.exit(1);
}
// A path on disk is a page too: a bare file path is not a URL, and
// Playwright rejects it with a protocol error, so turn it into one.
const onDisk = statSync(url, { throwIfNoEntry: false })?.isFile();
// Anything else has to carry a scheme, or Playwright fails with a
// protocol error that does not say the path was wrong.
if (!onDisk && !/^[a-z][a-z\d+.-]*:/i.test(url)) {
  console.error(`"${url}" is not a file on disk or a URL like https://example.com`);
  process.exit(1);
}
const target = onDisk ? pathToFileURL(resolve(url)).href : url;

// One item of what may come before a stylesheet's first rule: white space,
// a comment, @charset, an @layer statement or an @import. An @import after
// that point is ignored by browsers, so matching stops there. Groups 1 to 5
// hold the import's address, 6 its layer, supports and media conditions.
const PRELUDE = /\s+|\/\*[\s\S]*?\*\/|@charset[^;]*;|@layer[^;{]*;|@import\s*(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']*))\s*\)|"([^"]*)"|'([^']*)')([^;]*);/giy;

async function browserKit() {
  for (const name of ["playwright", "playwright-core"]) {
    try {
      return await import(name);
    } catch {}
    try {
      return createRequire(join(process.cwd(), "package.json"))(name);
    } catch {}
  }
  console.error("Playwright is not installed. In your project, run `npm install -D playwright` followed by `npx playwright install chromium`.");
  process.exit(1);
}

const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((path) => path && existsSync(path));
const { chromium } = await browserKit();
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
try {
  const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) }, colorScheme: scheme });
  await page.goto(target, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    const pause = (ms) => new Promise((done) => setTimeout(done, ms));
    const root = document.scrollingElement || document.documentElement;
    let last = root.scrollHeight;
    for (let step = 0; step < 30 && root.scrollTop < 20_000; step++) {
      window.scrollBy(0, window.innerHeight);
      await pause(150);
      const grown = root.scrollHeight;
      if (grown <= last && root.scrollTop + window.innerHeight >= grown) break;
      last = grown;
    }
    window.scrollTo(0, 0);
    const loaded = (image) =>
      new Promise((done) => {
        image.addEventListener("load", done, { once: true });
        image.addEventListener("error", done, { once: true });
      });
    const pending = [...document.images].filter((image) => !image.complete);
    await Promise.race([Promise.all(pending.map(loaded)), pause(5000)]);
  });
  // A file:// stylesheet can't be read from inside the page: Chromium
  // blocks fetch() of file:// URLs, and reading sheet.cssRules throws a
  // SecurityError for the opaque origin — so the snapshot pass below would
  // end up with empty text and drop the <link> anyway. Read file:// sheets
  // from disk here in Node and hand their text to the snapshot pass.
  // Only for a page that is itself on disk: a website must not be able to
  // name a local file and have it copied into the snapshot.
  const fileStyles = {};
  const readImports = (text, base) => {
    for (const [, a, b, c, d, e] of text.matchAll(PRELUDE)) {
      const href = a ?? b ?? c ?? d ?? e;
      if (href && URL.canParse(href, base)) readSheet(new URL(href, base).href);
    }
  };
  const readSheet = (href) => {
    if (!href.startsWith("file://") || href in fileStyles) return;
    try {
      fileStyles[href] = readFileSync(fileURLToPath(href), "utf8");
    } catch {
      return;
    }
    readImports(fileStyles[href], href);
  };
  if (page.url().startsWith("file://")) {
    const sheets = await page.evaluate(() => [...document.styleSheets].map((sheet) => ({ href: sheet.href, text: sheet.ownerNode?.textContent ?? "" })));
    for (const { href, text } of sheets) {
      if (href) readSheet(href);
      else readImports(text, page.url());
    }
  }
  const html = await page.evaluate(async ([label, scheme, fileStyles, PRELUDE]) => {
    const LIMIT = 3_000_000;
    const absolute = (value, base = location.href) => {
      try {
        return new URL(value, base).href;
      } catch {
        return value;
      }
    };
    const inlined = new Map();
    const inline = async (href) => {
      if (!href || href.startsWith("data:")) return href;
      if (!inlined.has(href)) {
        inlined.set(
          href,
          fetch(href)
            .then((response) => (response.ok ? response.blob() : null))
            .then((blob) =>
              blob && blob.size < LIMIT
                ? new Promise((done) => {
                    const reader = new FileReader();
                    reader.onload = () => done(reader.result);
                    reader.readAsDataURL(blob);
                  })
                : href,
            )
            .catch(() => href),
        );
      }
      return inlined.get(href);
    };
    const urls = async (css, base) => {
      const found = [...css.matchAll(/url\((['"]?)(?!data:)([^)'"]+)\1\)/g)];
      let result = css;
      for (const [whole, , value] of found) {
        if (/^(#|%23)/.test(value.trim())) continue;
        const data = await inline(absolute(value.trim(), base));
        result = result.split(whole).join(`url("${data}")`);
      }
      return result;
    };

    // Every sheet ends up in one <style>, where an @import after the first
    // rule is ignored, so put the text of each imported sheet in its place.
    // One that can't be read stays an @import, moved to the top of the <style>.
    const keptImports = [];
    const keepUnder = (media) => (statement) => (media ? `@import url("data:text/css,${encodeURIComponent(statement)}") ${media};` : statement);
    const load = async (href) =>
      fileStyles[href] ?? (await fetch(href).then((response) => (response.ok ? response.text() : null)).catch(() => null));
    const wrap = (text, conditions) => {
      const [, layer, name, supports, media] =
        /^(layer(?:\(([^)]*)\))?(?![\w-]))?\s*(?:supports\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\))?\s*([\s\S]*)$/i.exec(conditions);
      let result = text;
      if (layer) result = `@layer ${name ?? ""} {\n${result}\n}`;
      if (supports) result = `@supports (${supports}) {\n${result}\n}`;
      if (media) result = `@media ${media} {\n${result}\n}`;
      return result;
    };
    const expand = async (text, base, keep, chain) => {
      let result = "";
      let end = 0;
      for (const [whole, a, b, c, d, e, rest] of text.matchAll(PRELUDE)) {
        end += whole.length;
        const value = a ?? b ?? c ?? d ?? e;
        if (value === undefined) {
          result += whole;
          continue;
        }
        const href = absolute(value, base);
        if (!value || chain.includes(href)) continue;
        const conditions = rest.replace(/\/\*[\s\S]*?\*\//g, " ").trim();
        const imported = await load(href);
        if (imported === null) keptImports.push(keep(`@import url("${href}") ${conditions};`));
        else result += wrap(await expand(imported, href, (statement) => keep(keepUnder(conditions)(statement)), [...chain, href]), conditions) + "\n";
      }
      return result + (await urls(text.slice(end), base));
    };

    const css = [];
    const unreadable = new Set();
    for (const sheet of document.styleSheets) {
      const owner = sheet.ownerNode;
      let text = "";
      let base = location.href;
      if (sheet.href) {
        base = sheet.href;
        text = await fetch(sheet.href).then((response) => (response.ok ? response.text() : "")).catch(() => "");
      } else if (owner && owner.textContent.trim()) {
        text = owner.textContent;
      }
      if (!text) {
        try {
          text = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
        } catch {}
      }
      if (!text && sheet.href && fileStyles[sheet.href]) {
        text = fileStyles[sheet.href];
      }
      // Nothing could be read for this sheet (e.g. a cross-origin sheet
      // whose fetch is CORS-blocked and whose rules are unreadable): keep
      // its <link> in the snapshot instead of silently dropping the styles.
      if (!text && sheet.href) unreadable.add(sheet.href);
      const media = sheet.media && sheet.media.mediaText;
      const condition = media && media !== "all" ? media : "";
      text = await expand(text, base, keepUnder(condition), [base]);
      css.push(condition ? `@media ${condition} {\n${text}\n}` : text);
    }

    const copy = document.documentElement.cloneNode(true);
    // Freeze the browser's selected image before removing responsive markup.
    const images = document.querySelectorAll("img");
    copy.querySelectorAll("img").forEach((node, index) => {
      const selected = images[index].currentSrc;
      if (selected) node.setAttribute("src", selected);
    });
    copy.querySelectorAll("script, noscript, link[rel='preload'], link[rel='modulepreload'], style").forEach((node) => node.remove());
    // Drop inlined stylesheet links, but keep any sheet we couldn't read so
    // the snapshot still references its styles instead of losing them.
    copy.querySelectorAll("link[rel='stylesheet']").forEach((node) => {
      const href = absolute(node.getAttribute("href"));
      if (unreadable.has(href)) node.setAttribute("href", href);
      else node.remove();
    });
    copy.querySelectorAll("[srcset]").forEach((node) => node.removeAttribute("srcset"));
    copy.querySelectorAll("source").forEach((node) => node.remove());
    copy.querySelectorAll("[loading]").forEach((node) => node.removeAttribute("loading"));
    for (const node of copy.querySelectorAll("img[src], video[poster], image")) {
      const attr = node.tagName === "VIDEO" ? "poster" : node.tagName.toLowerCase() === "image" ? "href" : "src";
      const value = node.getAttribute(attr);
      if (value) node.setAttribute(attr, await inline(absolute(value)));
    }
    copy.querySelectorAll("a[href]").forEach((node) => node.setAttribute("href", absolute(node.getAttribute("href"))));
    for (const node of copy.querySelectorAll("[style*='url(']")) {
      node.setAttribute("style", await urls(node.getAttribute("style"), location.href));
    }
    const style = document.createElement("style");
    let text = [...keptImports, ...css].join("\n");
    if (scheme === "dark" || scheme === "light") {
      const other = scheme === "dark" ? "light" : "dark";
      text = text
        .replace(new RegExp(`prefers-color-scheme\\s*:\\s*${scheme}`, "g"), "min-width: 0px")
        .replace(new RegExp(`prefers-color-scheme\\s*:\\s*${other}`, "g"), "max-width: 0px");
      const meta = document.createElement("meta");
      meta.name = "color-scheme";
      meta.content = scheme;
      copy.querySelector("head").prepend(meta);
    }
    style.textContent = text;
    copy.querySelector("head").appendChild(style);
    if (label) {
      const meta = document.createElement("meta");
      meta.name = "unslop-pass";
      meta.content = label;
      copy.querySelector("head").prepend(meta);
    }
    return "<!doctype html>\n" + copy.outerHTML;
  }, [label ?? "", scheme, fileStyles, PRELUDE]);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(resolve(out), html);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: resolve(out).replace(/\.html?$/, "") + ".live.png" });
  console.log(`saved ${resolve(out)}${label ? ` as ${label}` : ""}`);
} finally {
  await browser.close();
}

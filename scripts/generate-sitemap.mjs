import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_URL = "https://flazeoxone-dev.github.io/ZeoxOne/";
const CATALOG_PATH = path.join(ROOT, "articles.json");
const SITEMAP_PATH = path.join(ROOT, "sitemap.xml");
const CHECK_ONLY = process.argv.includes("--check");

// Public, stable pages. Exclude feedback.html because it intentionally has noindex.
const STATIC_PAGES = [
  "",
  "articles.html",
  "decouvrir-zeoxone.html",
  "recommandations.html",
  "a-propos.html",
  "mentions-legales.html",
  "politique-confidentialite.html",
  "methodologie-editoriale.html",
  "soutenir.html",
  "shop/",
];

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function assertFileExists(relativePath, label) {
  const fullPath = path.resolve(ROOT, relativePath);
  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) {
    throw new Error(`Invalid path for ${label}: ${relativePath}`);
  }
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    throw new Error(`Missing file for ${label}: ${relativePath}`);
  }
}

function getLastModified(relativePath) {
  try {
    const date = execFileSync("git", ["log", "-1", "--format=%cs", "--", relativePath], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
  } catch {
    return null;
  }
}

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
if (!Array.isArray(catalog)) {
  throw new Error("articles.json must contain an array.");
}

const entries = new Map();

for (const page of STATIC_PAGES) {
  const filePath = page || "index.html";
  assertFileExists(filePath, "static page");
  const url = new URL(page, SITE_URL).href;
  entries.set(url, getLastModified(filePath));
}

for (const article of catalog) {
  if (!article || typeof article.url !== "string" || !article.url.trim()) {
    throw new Error("Every article in articles.json must have a non-empty url.");
  }

  const relativePath = article.url.replace(/^\/+/, "");
  if (!relativePath.startsWith("articles/") || relativePath.includes("..") || relativePath.includes("?") || relativePath.includes("#")) {
    throw new Error(`Article URL must be a clean path under articles/: ${article.url}`);
  }
  assertFileExists(relativePath, "article");

  const url = new URL(relativePath, SITE_URL).href;
  if (entries.has(url)) {
    throw new Error(`Duplicate sitemap URL: ${url}`);
  }
  entries.set(url, getLastModified(relativePath));
}

const urlsXml = [...entries.entries()]
  .map(([url, lastmod]) => {
    const lastmodXml = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
    return `  <url>\n    <loc>${escapeXml(url)}</loc>${lastmodXml}\n  </url>`;
  })
  .join("\n");

const output = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  urlsXml,
  "</urlset>",
  "",
].join("\n");

if (CHECK_ONLY) {
  const current = fs.existsSync(SITEMAP_PATH) ? fs.readFileSync(SITEMAP_PATH, "utf8") : "";
  if (current !== output) {
    console.error("sitemap.xml is out of date. Run: node scripts/generate-sitemap.mjs");
    process.exitCode = 1;
  } else {
    console.log(`Sitemap OK: ${entries.size} canonical URLs.`);
  }
} else {
  fs.writeFileSync(SITEMAP_PATH, output, "utf8");
  console.log(`Generated sitemap.xml with ${entries.size} canonical URLs.`);
}

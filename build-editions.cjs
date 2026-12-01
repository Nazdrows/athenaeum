"use strict";

// Called during deployment. Inputs are independent article files committed by
// the three writers; output is only an ephemeral publishing artifact.
const fs = require("node:fs");
const path = require("node:path");

const SERIES = [
  ["historia-mexico", "Historia de México"],
  ["cultura-universal", "Cultura universal"],
  ["actualidad-mundial", "Actualidad mundial"]
];
const root = process.cwd();
const input = path.join(root, "articles");
const output = path.join(root, "_site");

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date + "T12:00:00Z");
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === date;
}

function requireString(value, field, file) {
  if (typeof value !== "string" || !value.trim()) throw new Error(file + ": falta " + field);
}

function httpsUrl(value, field, file) {
  requireString(value, field, file);
  let url;
  try { url = new URL(value); } catch { throw new Error(file + ": URL inválida en " + field); }
  if (url.protocol !== "https:") throw new Error(file + ": se requiere HTTPS en " + field);
}

function articleFrom(file, date, series, section) {
  const raw = fs.readFileSync(file, "utf8");
  const a = JSON.parse(raw);
  for (const key of ["id", "title", "subtitle", "excerpt", "readTime"]) requireString(a[key], key, file);
  if (a.series !== series || a.published !== date || a.section !== section) {
    throw new Error(file + ": fecha o sección no corresponde al archivo");
  }
  if (!Array.isArray(a.body) || a.body.length < 2) throw new Error(file + ": cuerpo incompleto");
  a.body.forEach((p) => requireString(p, "body", file));
  const wordCount = a.body.join(" ").match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length || 0;
  if (wordCount < 1600) throw new Error(file + ": la lectura necesita al menos 1,600 palabras; tiene " + wordCount);
  if (!Array.isArray(a.citations) || !a.citations.length) throw new Error(file + ": faltan fuentes");
  a.citations.forEach((citation) => {
    if (!citation || typeof citation !== "object") throw new Error(file + ": cada fuente necesita texto y enlace");
    requireString(citation.text, "citations.text", file);
    httpsUrl(citation.url, "citations.url", file);
  });
  if (!Array.isArray(a.questions) || a.questions.length !== 3) throw new Error(file + ": se requieren tres preguntas");
  a.questions.forEach((q) => {
    requireString(q.question, "questions.question", file);
    requireString(q.answer, "questions.answer", file);
  });
  if (!Array.isArray(a.images) || a.images.length < 4) throw new Error(file + ": se requieren cuatro imágenes acreditadas");
  a.images.forEach((image) => {
    httpsUrl(image.url, "image.url", file);
    httpsUrl(image.source, "image.source", file);
    requireString(image.alt, "image.alt", file);
    requireString(image.credit, "image.credit", file);
  });
  a.image = a.images[0];
  return a;
}

const editions = [];
if (fs.existsSync(input)) {
  for (const entry of fs.readdirSync(input, {withFileTypes: true})) {
    if (!entry.isDirectory() || !validDate(entry.name)) continue;
    const files = SERIES.map(([series]) => path.join(input, entry.name, series + ".json"));
    if (!files.every(fs.existsSync)) continue;
    const articles = files.map((file, i) => articleFrom(file, entry.name, SERIES[i][0], SERIES[i][1]));
    editions.push({date: entry.name, isDemo: false, articles});
  }
}
editions.sort((a,b) => a.date.localeCompare(b.date));
editions.forEach((edition, i) => { edition.issue = i + 1; });
editions.reverse();

fs.mkdirSync(output, {recursive: true});
for (const name of ["index.html", "app.js", "styles.css", "site-config.js"]) {
  fs.copyFileSync(path.join(root, name), path.join(output, name));
}
const payload = editions.length ? {source: "github", editions} : JSON.parse(fs.readFileSync(path.join(root, "demo-editions.json"), "utf8"));
fs.writeFileSync(path.join(output, "demo-editions.json"), JSON.stringify(payload));
console.log(editions.length + " ediciones completas preparadas");

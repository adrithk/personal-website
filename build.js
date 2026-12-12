import fs from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { read, partial, projects, num, href, escape, row, navigation, diagram } from "./components.js";
import { photos, responsive, share } from "./media.js";

const out = "dist";
const origin = new URL(
  process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "http://127.0.0.1:4179"),
).origin;
const write = (file, data) => {
  fs.mkdirSync(dirname(out + "/" + file), { recursive: true });
  fs.writeFileSync(out + "/" + file, data);
};
const versioned = (name, content) => {
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 12);
  const file = "static/" + name.replace(".", "." + hash + ".");
  write(file, content);
  return "/" + file;
};
if (fs.existsSync(out)) {
  if (!fs.existsSync(out + "/.generated")) throw Error("Unexpected output directory");
  fs.rmSync(out, { recursive: true });
}
write(".generated", "");
fs.mkdirSync(out + "/assets/coffee", { recursive: true });
for (const file of ["navigation.mp4", "navigation-poster.jpg", "favicon.svg", "fonts"])
  fs.cpSync("src/assets/" + file, out + "/assets/" + file, { recursive: true });
await sharp("src/assets/favicon.svg", { density: 300 })
  .resize(180)
  .png()
  .toFile(out + "/assets/apple.png");
await photos(out + "/assets/");
const styles = versioned("styles.css", read("styles.css"));
const python = versioned("python.css", read("python.css"));
const scripts = {};
for (const script of ["site", "terrain", "robot-arm", "lidar-bot", "resume"])
  scripts[script] = versioned(script + ".js", read("assets/" + script + ".js"));
const pages = JSON.parse(read("pages.json"));
pages["404"] = { title: "Page not found", description: "Return to the portfolio of Adrith Kurlagunda." };
const sitemap = [];
for (const [key, page] of [...Object.entries(pages), ...projects.map((p) => [p.slug, p])]) {
  const index = projects.indexOf(page);
  const home = key === "home";
  const path = page.slug ? href(page) : home ? "/" : key === "404" ? "/404.html" : "/" + key + "/";
  const url = origin + path;
  const visible = !["404", "resume"].includes(key);
  if (visible) sitemap.push(url);
  const title = home
    ? "Adrith Kurlagunda — UCLA · Machine Learning &amp; Robotics"
    : page.title + " — Adrith Kurlagunda";
  const image = origin + "/assets/share-" + key + ".png";
  await share(page.title, key, out + "/assets/");
  const data = {
    "@context": "https://schema.org",
    "@type": home ? "Person" : page.slug ? "CreativeWork" : "CollectionPage",
    name: page.title,
    url,
    image,
    description: page.description,
  };
  if (home)
    data.sameAs = [
      "https://github.com/adrithk",
      "https://www.linkedin.com/in/adrith-kurlagunda-428865277/",
      "https://x.com/adrithk82",
    ];
  if (page.slug) data.author = { "@type": "Person", name: "Adrith Kurlagunda", url: origin + "/" };
  const includes = [
    "site",
    ...(home ? ["terrain", "robot-arm", "lidar-bot"] : []),
    ...(key === "resume" ? ["resume"] : []),
  ];
  const body = responsive(read("pages/" + key + ".html"))
    .replace("{{title}}", page.title)
    .replace("{{number}}", num(index))
    .replace("{{navigation}}", () => navigation(index))
    .replace("{{featured}}", () =>
      projects
        .filter((p) => p.featured)
        .map((p, i) => row(p, i, true))
        .join("\n"),
    )
    .replace("{{completed}}", () => projects.map((p, i) => (p.status ? "" : row(p, i))).join("\n"))
    .replace("{{progress}}", () => projects.map((p, i) => (p.status ? row(p, i) : "")).join("\n"))
    .replace(/{{diagram:([\w-]+)}}/g, (_, key) => diagram(key));
  if (body.includes("{{")) throw Error(key);
  write(
    path.slice(1) + (path.endsWith("/") ? "index.html" : ""),
    `<!doctype html>
<html lang="en" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#101010">
<title>${title}</title>
<meta name="description" content="${escape(page.description)}">
${!visible ? '<meta name="robots" content="noindex">' : ""}
${
  visible
    ? `<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escape(page.description)}">
<meta property="og:type" content="${page.slug ? "article" : "website"}">
<meta property="og:image" content="${image}">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<script type="application/ld+json">${JSON.stringify(data)}</script>`
    : ""
}
<link rel="icon" href="/assets/favicon.svg">
<link rel="apple-touch-icon" href="/assets/apple.png">
${["fraunces", "dm-sans"].map((font) => `<link rel="preload" href="/assets/fonts/${font}-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>`).join("\n")}
<link rel="stylesheet" href="${styles}">
${key === "pythongpt" ? `<link rel="stylesheet" href="${python}">` : ""}
${includes.map((s) => `<script defer src="${scripts[s]}"></script>`).join("\n")}
</head>
<body class="${key}-page">
<a class="skip" href="#main">Skip to content</a>
${partial("icons.html")}
${home ? '<canvas class="terrain-canvas" aria-hidden="true"></canvas>' : ""}
<div class="shell">
${partial("header.html").replace("{{current}}", key === "projects" ? 'aria-current="page"' : "")}
${body}
${partial("footer.html")}
</div>
${body.includes("diagram-view") ? '<dialog id="full" aria-label="Full diagram"><form method="dialog"><button>Close ×</button></form><div class="scroll" tabindex="0" role="region" aria-label="Scrollable diagram"></div></dialog>' : ""}
</body></html>`,
  );
}
write("robots.txt", "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n");
write(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    sitemap.map((url) => "<url><loc>" + url + "</loc></url>").join("\n") +
    "</urlset>",
);
console.log("Built", out, origin);

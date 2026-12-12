import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const config = JSON.parse(fs.readFileSync("vercel.json"));
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  mp4: "video/mp4",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  xml: "application/xml",
  txt: "text/plain",
};

export function serve(folder = "dist", port = 4179) {
  return http
    .createServer((req, res) => {
      let url;
      try {
        url = new URL(req.url, "http://localhost").pathname;
      } catch {
        res.writeHead(400).end();
        return;
      }
      for (const { key, value } of config.headers[0].headers) res.setHeader(key, value);
      res.setHeader("Cache-Control", "no-store");
      const go = (dest) => res.writeHead(308, { Location: dest }).end();
      if (url.endsWith("/index.html")) return go(url.slice(0, -10));
      if (url === "/resume.html") return go("/resume/");
      let file = folder + url;
      if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
        if (!url.endsWith("/")) return go(url + "/");
        file += "index.html";
      }
      if (
        !fs.statSync(file, { throwIfNoEntry: false })?.isFile() ||
        !types[path.extname(file).slice(1)]
      ) {
        file = folder + "/404.html";
        res.statusCode = 404;
      }
      const size = fs.statSync(file).size;
      res.setHeader("Content-Type", types[path.extname(file).slice(1)]);
      res.setHeader("Accept-Ranges", "bytes");
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      let start = 0,
        end = size - 1;
      if (range) {
        start = Number(range[1]);
        if (range[2]) end = Math.min(end, Number(range[2]));
        if (start > end) return res.writeHead(416).end();
        res.statusCode = 206;
        res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
      }
      res.setHeader("Content-Length", end - start + 1);
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(file, { start, end })
        .on("error", () => res.destroy())
        .pipe(res);
    })
    .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) serve();

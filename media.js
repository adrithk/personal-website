import sharp from "sharp";
import { escape } from "./components.js";
export async function photos(out) {
  for (const file of ["robot", "room-map", "coffee/latte-01", "coffee/latte-02", "coffee/latte-03"]) {
    const coffee = file.startsWith("coffee");
    const image = sharp("src/assets/" + file + ".jpg").rotate();
    for (const w of coffee ? [160, 320, 480] : [400, 800, 1200]) {
      await image
        .clone()
        .resize(w, coffee ? w : undefined, { withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(out + file + "-" + w + ".webp");
    }
    if (coffee)
      await image
        .clone()
        .webp({ quality: 88 })
        .toFile(out + file + ".webp");
  }
  await sharp("src/assets/robot.jpg")
    .rotate()
    .extract({ left: 260, top: 690, width: 800, height: 555 })
    .resize(360)
    .webp()
    .toFile(out + "robot-thumb.webp");
}
export function responsive(body) {
  return body
    .replace(/src="\/assets\/(coffee\/latte-0\d|robot|room-map)(?:-thumb)?\.jpg"/g, (_, path) => {
      const coffee = path.startsWith("coffee");
      const widths = coffee ? [160, 320, 480] : [400, 800, 1200];
      const sizes = coffee ? "(max-width:560px) 30vw, 150px" : "(max-width:560px) 90vw, 364px";
      return `src="/assets/${path}-${widths[1]}.webp" srcset="${widths.map((w) => "/assets/" + path + "-" + w + ".webp " + w + "w").join(", ")}" sizes="${sizes}"`;
    })
    .replace(/(coffee\/latte-0\d)\.jpg/g, "$1.webp")
    .replaceAll('width="600" height="800"', 'width="320" height="320"');
}
export async function share(title, slug, out) {
  const words = title.split(" ");
  const lines = [""];
  for (const word of words) {
    if (lines.at(-1).length + word.length > 21) lines.push("");
    lines[lines.length - 1] = (lines.at(-1) + " " + word).trim();
  }
  const tag =
    slug === "pythongpt"
      ? "HumanEval+   54.3%     /     MBPP+   53.4%"
      : "UCLA    /    Machine learning &amp; robotics";
  let dots = "";
  for (let i = 0; i < 70; i++)
    for (let j = 0; j < 20; j++) {
      const y =
        530 +
        j * 11 -
        155 * Math.exp(-(((i - 57 - j * 0.45) / 10) ** 2)) +
        25 * Math.sin(i * 0.12 + j * 0.2);
      dots += `<circle cx="${i * 18}" cy="${y}" r="2.8" fill="${i < 40 ? "#79334d" : "#93699a"}"/>`;
    }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#101010"/>${dots}
    <g font-family="monospace" font-size="28" fill="#dba7b0"><text x="70" y="90">adrithk</text><text x="70" y="430">${tag}</text></g>
    <g font-family="Georgia,serif" font-size="80" fill="#ded5c6">${lines.map((line, i) => `<text x="70" y="${270 - (lines.length - 1) * 38 + i * 90}">${escape(line)}</text>`).join("")}</g></svg>`;
  await sharp(Buffer.from(svg))
    .png()
    .toFile(out + "share-" + slug + ".png");
}

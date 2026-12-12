import { readFileSync } from "node:fs";
export const read = (path) => readFileSync("src/" + path, "utf8").trim();
export const partial = (name) => read("partials/" + name);
export const projects = JSON.parse(read("projects.json"));
export const num = (i) => String(i + 1).padStart(2, "0");
export const href = (p) => "/projects/" + p.slug + "/";
export const escape = (value) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

const mini = {
  pythongpt:
    '<path d="M20 15v74h110" opacity=".45"/>' +
    [9.1, 28, 34.1, 50.6, 54.3]
      .map(
        (score, i) =>
          `<rect x="${27 + i * 21}" y="${88 - score * 1.25}" width="14" height="${score * 1.25}" fill="currentColor" opacity="${0.32 + i * 0.17}"/>`,
      )
      .join("") +
    '<path d="M20 19h110" stroke-dasharray="3 4" stroke="#d59699"/>',
  relist:
    '<rect x="15" y="16" width="120" height="74" rx="5"/><path d="M15 29h120M25 22h3m4 0h3m4 0h3M34 41l-10 9 6 8 6-4v22h23V54l6 4 6-8-11-9h-7q-6 11-12 0zM81 42h41M81 50h30M81 58h34"/><rect x="81" y="67" width="39" height="10" fill="currentColor" opacity=".5"/>',
  "solar-water-purification":
    '<g transform="translate(0 6) scale(.38)">' +
    partial("solar.svg")
      .match(/<g stroke=.*?<\/g>/s)[0]
      .replace("1.4", "3") +
    "</g>",
  "ping-pong-bot":
    '<g transform="translate(-13 19) scale(.25)">' +
    partial("bot-study.svg")
      .match(/<g stroke=.*?<\/g>\s*<g fill=/s)[0]
      .split("<g fill=")[0]
      .replace("1.3", "4") +
    "</g>",
};
export function row(project, i, featured = false) {
  const h = featured ? "h3" : "h2";
  const art = mini[project.slug]
    ? `<svg viewBox="0 0 150 104" stroke="currentColor" fill="none">${mini[project.slug]}</svg>`
    : '<img src="/assets/robot-thumb.webp" loading="lazy" width="150" height="104" alt="">';
  const heading = `<${h}><a href="${href(project)}">${project.title}</a></${h}>`;
  return `<article class="project-row">
    <span class="project-number" aria-hidden="true">${num(i)}</span>
    <div class="row-copy">
      ${project.status ? `<div class="project-title-line">${heading}<span class="project-status-badge">${project.status}</span></div>` : heading}
      <p>${project.summary}</p>
      <div class="tags">${project.tags}</div>
    </div>
    <div class="project-thumb" aria-hidden="true">${art}</div>
  </article>`;
}
export function navigation(index) {
  return (
    '<nav class="project-next" aria-label="Project navigation">' +
    [-1, 1]
      .map((offset) => {
        const p = projects[(index + offset + projects.length) % projects.length];
        return `<a href="${href(p)}"><span class="next-label">${offset < 0 ? "← Previous" : "Next →"}</span><span class="next-title">${p.title}</span></a>`;
      })
      .join("") +
    "</nav>"
  );
}
const steps = {
  "pg-lineage": [
    ["Base · B0", "Qwen2.5-Coder-0.5B · 9.1%"],
    ["First run", "B0 → S1 · 28.0%"],
    ["Main run", "B0 → S2 · 34.1% → S3 · 50.6% → GRPO · 54.3%"],
    ["Reference", "B0 → Qwen Instruct · 54.9%"],
  ],
  solar: [
    ["Water inlet", "Water enters the metal coil."],
    ["Fresnel dome", "Concentrated sunlight heats the coil."],
    ["Temperature sensor", "The controller reads the water temperature."],
    ["Water outlet", "The solenoid valve opens at the set temperature."],
  ],
  "bot-study": [
    ["Two cameras", "Fixed views overlap above the table."],
    ["Slow feed", "The ball approaches a small target zone."],
    ["Proposed return", "The SO-101 arm meets the ball within reach of the paddle."],
  ],
};
export function diagram(key) {
  const small =
    key === "pg-chart"
      ? [
          ["B0", 9.1],
          ["S1", 28],
          ["S2", 34.1],
          ["S3", 50.6],
          ["GRPO", 54.3],
          ["Instruct", 54.9],
        ]
          .map(
            ([name, v]) =>
              `<div class="bar">${name}<span><i style="width:${(v / 60) * 100}%"></i></span>${v.toFixed(1)}%</div>`,
          )
          .join("")
      : steps[key].map(([name, value]) => `<div class="step"><b>${name}</b>${value}</div>`).join("");
  return `<div class="diagram-view">${partial(key + ".svg")}<div class="small-diagram">${small}</div>
    <button class="expand" hidden type="button">Expand diagram ↗</button></div>`;
}

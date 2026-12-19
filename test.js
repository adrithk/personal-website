import { createRequire } from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
import { once } from "node:events";
import { serve } from "./serve.js";
import { projects, href } from "./components.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const server = serve("dist", 0);
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
const errors = new Set();
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("console", (e) => {
    if (e.type() === "error" && !e.text().includes("404")) errors.add(e.text());
  });
  for (const width of [390, 1440, 320, 568, 768, 820]) {
    await page.setViewportSize({ width, height: width === 568 ? 320 : width === 1440 ? 900 : 844 });
    for (const route of ["/", "/projects/", ...projects.map(href), "/resume/", "/missing/"]) {
      const response = await page.goto(url + route);
      assert.equal(response.status(), route === "/missing/" ? 404 : 200);
      await page.evaluate(() => document.fonts.ready);
      const problems = await page.evaluate(() => {
        const issues = [];
        for (const e of document.querySelectorAll(
          "h1,h2,h3,p,li,table,td,a,button,.project-row,.pg-table-wrap,.project-thumb,.tags",
        )) {
          const r = e.getBoundingClientRect();
          if (
            r.width &&
            (r.right > innerWidth + 1 ||
              r.left < -1 ||
              (e.clientWidth && e.scrollWidth > e.clientWidth + 2))
          )
            issues.push(e.tagName + " " + e.innerText.slice(0, 25));
        }
        for (const a of document.querySelectorAll('a[href^="#"]'))
          if (!document.getElementById(a.hash.slice(1))) issues.push(a.hash);
        return issues;
      });
      if (problems.length) errors.add(JSON.stringify([width, route, problems]));
      assert.equal(await page.locator("#review").count(), 0);
      if (width === 390 || width === 1440) {
        await page.evaluate(fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"));
        const violations = await page.evaluate(async () =>
          (
            await axe.run({
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
            })
          ).violations.map((v) => [v.id, v.nodes[0].target]),
        );
        if (violations.length) errors.add(JSON.stringify([route, violations]));
        if (route === "/") {
          await page.waitForTimeout(1500);
          await page.evaluate(() => {
            window.positions = [];
            window.addEventListener("scroll", () => positions.push(scrollY));
          });
          await page.locator(".scroll-cue").click();
          await page.waitForURL("**/#work");
          await page.waitForTimeout(100);
          const positions = await page.evaluate(() => window.positions);
          assert(positions.filter((y) => y > 0 && y < positions.at(-1)).length >= 3);
          assert.equal(await page.evaluate(() => document.activeElement.id), "work");
          console.log("Scroll", width, positions.length, "frames");
          if (width === 1440) {
            const overlay = page.locator(".lidar-canvas");
            const painted = () =>
              overlay.evaluate((c) =>
                c
                  .getContext("2d")
                  .getImageData(0, 0, c.width, c.height)
                  .data.some((v) => v !== 0),
              );
            await page.locator(".project-row h3 a").first().hover();
            await page.waitForTimeout(250);
            assert.equal(await painted(), false, "No scan or brackets on hover");
            await page.mouse.click(120, 370);
            await page.waitForTimeout(250);
            assert.equal(await painted(), true, "Click still deploys a rover");
          }
          assert.equal(
            await page
              .locator(".row-copy p")
              .first()
              .evaluate((e) => getComputedStyle(e).opacity),
            "1",
          );
        }
        if (await page.locator(".expand").count()) {
          await page.locator(".expand").last().click();
          assert(await page.locator("dialog").isVisible());
          await page.keyboard.press("Escape");
        }
      }
    }
    console.log("Checked", width);
  }
  await page.goto(url);
  assert.equal(await page.locator("#motion").count(), 0);
  assert.equal(await page.locator(".nav a").innerText(), "Projects");
  assert.match(await page.locator(".terrain-hint").textContent(), /descend the gradient/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector("html.still");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 820, height: 500 });
  await page.waitForTimeout(350);
  assert.equal(await page.locator(".terrain-canvas").evaluate((c) => c.height), 500);
  for (const file of [
    "/assets/Adrith_Kurlagunda_Resume.pdf",
    "/assets/resume-preview.png",
    "/README.md",
    "/src/projects.json",
  ])
    assert.equal((await page.request.get(url + file)).status(), 404);
  const video = await page.request.get(url + "/assets/navigation.mp4", {
    headers: { Range: "bytes=0-99" },
  });
  assert.equal(video.status(), 206);
  const touch = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  });
  await touch.goto(url);
  await touch.evaluate(() => document.fonts.ready);
  assert.equal(await touch.locator(".lidar-canvas").count(), 0);
  await touch.waitForSelector(".terrain-hint.on");
  assert((await touch.locator(".arm-canvas").boundingBox()).width >= 180);
  assert((await touch.locator(".hero .socials").boundingBox()).height <= 45);
  const fade = await touch.locator(".terrain-canvas").evaluate(async (canvas) => {
    const frames = [];
    const nextFrame = () => new Promise(requestAnimationFrame);
    for (const top of [0, 80, 160, 240, 320, 0]) {
      scrollTo({ top, behavior: "instant" });
      await nextFrame();
      await nextFrame();
      frames.push(Number(getComputedStyle(canvas).opacity));
      if (canvas.getBoundingClientRect().bottom > document.querySelector("#work").getBoundingClientRect().top + 1)
        throw Error("Terrain overlaps selected work");
    }
    return frames;
  });
  assert.equal(fade[0], 1);
  assert(fade.slice(1, 5).every((value, i) => value < fade[i]));
  assert.equal(fade[4], 0);
  assert.equal(fade[5], 1);
  await touch.tap(".scroll-cue");
  await touch.waitForTimeout(900);
  await touch.tap(".project-row h3 a");
  await touch.waitForURL("**/projects/pythongpt/", { timeout: 4000 });
  await touch.tap(".expand");
  await touch.locator("dialog").waitFor({ state: "visible", timeout: 4000 });
  await touch.tap("dialog button");
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(url);
  await plain.keyboard.press("Tab");
  await plain.keyboard.press("Enter");
  assert.equal(await plain.evaluate(() => document.activeElement.id), "main");
  assert.equal(await plain.locator(".project-row").count(), 3);
  console.log([...errors]);
  assert.equal(errors.size, 0);
} finally {
  await browser.close();
  server?.close();
}

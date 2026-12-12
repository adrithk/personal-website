# Adrith’s personal website

This portfolio builds static HTML, versioned CSS and JavaScript, responsive photos and social images. Use Node 24 or newer.

## Preview locally

Run `npm ci` and `npm run preview`, then open http://127.0.0.1:4179/. Rebuild after editing. Keep local design studies in the ignored `previews/` folder.

## Edit the site

- Update project ordering, summaries, featured selections and status in `src/projects.json`.
- Edit individual pages in `src/pages/`, metadata in `src/pages.json` and common markup in `src/partials/`. Shared components are in `components.js`.
- Edit `src/styles.css` for the shared styles and `src/python.css` for PythonGPT tables.
- The original gradient landscape lives in `src/assets/terrain.js`. Below the introduction, a click on empty space deploys a rover. Moving the pointer alone has no effect there.
- The résumé page is a placeholder. Files are copied into the public output only when included in the build.

## Test and deploy

For local browser checks install Chrome and run `npm install --no-save playwright@1.62.1`, `npm run build`, then `npm test`. The GitHub workflow uses Chromium.

Vercel runs `npm run build` and serves only `dist/`. Set `SITE_URL` to the public HTTPS origin for canonical links, the sitemap and sharing cards. Otherwise the build uses `VERCEL_PROJECT_PRODUCTION_URL` or the local server address. Review locally and get approval for each update before publishing.

## Content sources

- Name and professional links: supplied résumé and application profile.
- Engineering focus, UCLA description, coffee, spikeball, and soccer: Adrith’s instructions for this site.
- Robot case study and local photographs/video: the current `autonomous-mapping-robot` README and demonstration assets. Physical mapping is teleoperated; demonstrated autonomous navigation uses operator-selected goals. Physical autonomous exploration is not claimed.
- Relist: the current `Resale Automator` README. The supported workflow ends at CSV export for manual Depop import. It is listed on the all-projects page but not in the homepage selection.
- Solar system: résumé project description and patent US12528717B1. The schematic is an original explanatory diagram, not a construction drawing or certification.
- PythonGPT: the PyDrithGPT project summary Adrith supplied on November 27, 2026, plus the local `pydrithgpt` training log for row counts. It is the first project on the homepage and the all-projects page. Every score is pass@1 under one protocol (chat prompt, greedy, 512-token limit, EvalPlus in Docker): final GRPO model 54.3 HumanEval+ / 53.4 MBPP+ against Qwen2.5-Coder-0.5B-Instruct's 54.9 / 43.9. GRPO gains over S3 are described as close to noise, and the model's code-only answers are stated as a limit.
- Ping pong bot (TBD): the project's system-design discussions and SO-101 schematic. Two fixed 60/120 fps cameras, slow low-spin feeds, predictive interception, and a later learned controller are proposals. No hardware implementation or successful return is claimed. It appears only on the all-projects page, with a dedicated detail page; the homepage selection stays curated separately.

## Robot arm

The homepage hero art is a robot arm on a table (`src/assets/robot-arm.js`, drawn on `.arm-canvas` inside `.hero-art`). On a loop it picks up two cubes and a ball one at a time and drops them into a bin; the bin then empties and the round starts again. Two-link inverse kinematics place the wrist, with the fingertips kept pointing straight down. `BASE`, `L1`/`L2`/`L3` (link lengths), `SPOTS`, `BIN` and `PER` (seconds per object) at the top of the arm set the layout and pace. With reduced motion it is drawn still; without JavaScript the figure is empty, since it is decorative.

## Homepage terrain

Behind the homepage introduction sits a dotted loss landscape in the site's violet-to-pink palette, shading toward the wordmark's dusty rose near the bottom. On load the dots spawn in as a wave spreading across the range. Dots shift away from the cursor, and a click on an empty part of the introduction drops a ball from the cursor that rolls slowly down the gradient, leaves a fading trail, and sends a ripple through the dots when it settles. Dots behind the copy and the diagram are dimmed so the text stays clear. While scrolling, the backdrop drifts up a little and fades out within the first part of the screen, so the next section arrives on the plain page. The scroll cue reads “Scroll for more”. Once the terrain has loaded, a small hint (“click anywhere to descend the gradient”, or “tap” on touch screens) appears at the bottom left of the introduction, or under the social links on phones, and fades out together with the backdrop when scrolling down.

- **Script:** `src/assets/terrain.js` draws on one 2D canvas (`.terrain-canvas` in `src/pages/home.html`), row by row from back to front so nearer ridges hide what is behind them. `ground()` shapes the mountains, `CAM` sets the viewpoint, `SP` the dot spacing (wider on phones), `STOPS` and `ROSE` the colours, `DRIFT` how far the backdrop moves while it fades, and `TRAIL_LIFE` how long a ball's trail lasts. Overall brightness is the `let a = fog * (…)` line in the frame loop.
- **Performance:** the still scene is drawn once into an offscreen cache and redrawn about once a second for the slow colour drift (`CACHE_EVERY`). Only the patch around the cursor is redrawn live; the whole scene is redrawn every frame only during the spawn-in and while a ripple runs. Dots that nearer ridges always hide are found when the grid is built and never drawn, and the loop sleeps whenever nothing moves. If you change how far the cursor can move a dot (`PUSH`, `LIFT_PX`, `SETTLE`, `MAX_SIZE`), keep those constants accurate, since the hidden-dot test relies on them.
- **Styles:** the “Homepage terrain” block in `src/styles.css` fixes the canvas behind the page.
- **Fallbacks:** without JavaScript the homepage is the ordinary page. With reduced motion the terrain is drawn still, with no spawn-in or balls. It is hidden when printing.
- **Design studies:** the versions that led here are in the ignored `previews/` folder (`opening-options/`, `ml-backgrounds/`, `subtle-backgrounds/`, `descent/`, `terrain/` and `terrain-home/`).

## Personal sections — discuss before implementing

Adrith has now authorized the coffee expansion and supplied three photos. Its tone is personal: taking time, relaxing, thinking, making coffee, and exploring neighborhoods through café hopping. Do not turn it into an engineering analogy.

The earlier “Before UCLA” experience list has been removed from the homepage at Adrith’s request. Keep personal content secondary to engineering.

## Color direction and references

- [Pentagram — Dataland](https://www.pentagram.com/work/dataland): spare dark fields, negative space, typography, and selective color. Applied here through preserving the black canvas and limiting colored surfaces.
- [Pentagram — National Building Museum](https://www.pentagram.com/work/national-building-museum): a refined red-led identity. Applied here as small burgundy rules and diagram strokes.
- [Material Design — Dark theme](https://m2.material.io/design/color/dark-theme.html): sparse accents, with lighter tonal variants for legibility on dark surfaces.
- [W3C — Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): verify at least 4.5:1 for normal text. Dark burgundy and deep plum are decorative; text uses lighter rose and violet tones.

Adjust `--burgundy`, `--burgundy-edge`, `--plum`, and `--purple-edge` for decorative color. Adjust `--accent-warm` and `--accent` for readable accent text. Social links use inline GitHub, LinkedIn, X, and email icons instead of external-link arrows.

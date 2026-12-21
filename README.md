# TWang Work Archive
Tiansheng Wang's course work at ArtCenter College of Design, organized as **term > class (course number) > project**.
Live site: https://twangd.github.io/TWang-Portfolio/

## Layout

```
/                                  TWang Work Archive (home): every term, its classes and their projects
accd-2026-fall/                    ACCD 2026 Fall (term page)
  gmdp-549a-01/                    GMDP-549A-01
    castaic-lake/                  Project 1: Castaic Lake motion poster
    portrait-in-the-cyber-space/   Project 2: Portrait
    index-instruction/             Project 3: Index & Instruction poster (P3 Drawing Systems)
  gmdp-548a-01/                    GMDP-548A-01
    take-me-to-a-place/            Take Me To A Place, a table installation about Big Bear Lake
  gmdp-504-01/                     GMDP-504-01
    politics-of-photographic-heritage/   Research paper on the Hasselblad 907X & CFV 100C, with a PDF download
  gmdp-516-01/                     GMDP-516-01: the weekly sites, in week order
    first-html/                    Week 1: Hello World and a fish made of text
    fan-fan/                       Weeks 2 and 3: one page, three layouts, with the JavaScript photo gallery (in-class/: Intro to CSS, in-class-javascript/: Intro to JavaScript)
    chaotic-bounce-and-the-struggle/   Week 4: p5.js sketch with sound (in-class/: the first sketch)
    time-and-oscillation/          Week 5: p5.js motion study (in-class/: Rotation)
    power-budget/                  Week 7: interactive PC power builder
    gesture-player/                Week 8: hand-gesture music player (in-class/: Hand Pose Game)
    push-turn-blink/               Week 10: one LED, one button, one knob on an ESP32
    touch-bloom/                   Weeks 12 and 13: four sensors steering a flower in Processing
    air-synth/                     Week 14: a French horn in a box, played in the air
```

### Naming rules
- Folders are lowercase with hyphens: term `accd-<year>-<season>`, class = course number with section (`gmdp-549a-01`), project = its title.
- On the site, the term is written **ACCD 2026 Fall** and a class by its course number only, **GMDP-549A-01** (no course name, and no `.26FA` suffix since the term already says it).
- Page titles read `Project title · Course number · Term · TWang Work Archive`.
- There are no class pages: a class is a heading on the home and term pages, not a link. Every project page links back to its class section on the term page (`← ACCD 2026 Fall`) and carries the credit line "Tiansheng Wang · ArtCenter College of Design · 2026 Fall".
- Cards are numbered 01, 02, 03 in order within each class. A project is called the same thing on its card, in its page heading and in its page title; the folder name may be longer (`portrait-in-the-cyber-space/` is **Portrait**, `index-instruction/` is **Index & Instruction**).
- Each project folder has its own `thumb.jpg` (1280×720) for the cards on the home and term pages.

### Adding work
1. Put the project in `accd-<term>/<course>/<project-title>/` with an `index.html` and a `thumb.jpg`.
2. Add a card for it under its class on the term page and on the home page.
3. For a new term, add a term folder and page, and a section for it on the home page.

### Shared files
| Path | What it is |
| --- | --- |
| `css/archive.css` | Styles for the home and term pages |
| `css/project.css` | Styles for scrolling project pages (title block, details list, hairline tables, buttons, code, footer). The GMDP-516-01 pages use it; each adds its own few rules in a `<style>` block |
| `css/credit.css` | The credit line on every project page: in the footer on scrolling pages, pinned to a corner on the full-screen posters |
| `js/jellyfish.js` | Draws and animates the jellyfish behind the archive pages, as technical-drafting linework: one main jellyfish (`FRONT`) with drafting marks, and faint ones behind it (`GHOSTS`); those two tables at the top set where each sits, how big, which way it points and how strong its ink is |
| `tools/` | Scripts that generated Project 3's graphics |

### GMDP-516-01
These pages were first published in the `WEBSite` repo (`W1/` to `W14/`) with a different look each week. Here they share the archive's scheme: the page around each piece is aluminum, black and hairlines, and the pieces themselves (sketches, photos) keep their own colours. Power Budget and Gesture Player are interfaces, so their drawings were turned to black and grey too. An in-class exercise sits in its project's `in-class/` folder and is linked from the foot of the project page. Week 12 was an earlier copy of Touch Bloom, so it is archived once. Week 3's My Cat Gallery is part of the Fan Fan page; `my-cat-gallery/` only forwards there. Week 9 was an early version of Portrait, which is archived under GMDP-549A-01, so it is not repeated here.

### Old addresses
The pages first lived at `project-1/`, `project-2/`, `project-3/` (with `process/` and `simulator/`), `take-me-to-a-space/` and `gmdp-504/`. Each of those folders now holds only a small page that forwards to the new address, so links already shared keep working. Take Me To A Place was first published as `take-me-to-a-space/`; `accd-2026-fall/gmdp-548a-01/take-me-to-a-space/` forwards to it too. The class folders (`accd-2026-fall/gmdp-549a-01/` etc.) likewise only forward to that class's section on the term page.

### Project folders
**castaic-lake/**: `index.html` is the poster page with all styles; `js/` holds map data (`map-data.js`), drawing code and the poster animation (`poster.js`); `assets/` holds terrain and depth data (JSON).

**index-instruction/**: `index.html` is the poster (Index melt over the Instruction drawing); `img/` and `melt/` hold ink graphics and key frames made from the Part A photos; `process/` is the documentation page with the write-up for Part A and Part B; `simulator/` is the instruction drawing simulator.

### Preview locally
The pages load data with `fetch`, so open them through a local server and not by double-clicking.
In VS Code, install the **Live Server** extension, right-click an `index.html`, and choose **Open with Live Server**.

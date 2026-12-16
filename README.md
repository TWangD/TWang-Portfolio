# TWang Portfolio
Archive of course work: GMDP-549A-01, GMDP-548A-01 and GMDP-504-01. Live site: https://twangd.github.io/GMDP-549A-01.26FA/

## Layout

| Folder | What it is | Live link |
| --- | --- | --- |
| `/` (`index.html`) | Landing page "TWang Portfolio": one section per course (GMDP-549A-01, GMDP-504-01), a card per project (thumbnails in `thumbs/`) | https://twangd.github.io/GMDP-549A-01.26FA/ |
| `project-1/` | GMDP-549A-01.26FA Project 1: Castaic Lake motion poster | https://twangd.github.io/GMDP-549A-01.26FA/project-1/ |
| `project-3/` | GMDP-549A-01.26FA Project 3: INDEX / INSTRUCTION poster (P3 Drawing Systems) | https://twangd.github.io/GMDP-549A-01.26FA/project-3/ |
| `take-me-to-a-space/` | GMDP-548A-01 Dev Studio 3: Take Me To A Space, a table installation about Big Bear Lake (statement, process, photos in `img/`, video `img/shadow.mp4`) | https://twangd.github.io/TWang-Portfolio/take-me-to-a-space/ |
| `gmdp-504/` | GMDP-504-01 research paper (Hasselblad 907X & CFV 100C): the paper built as an HTML page (`index.html`, figures in `img/`), with a Download PDF link to `Hasselblad_Paper.pdf` | https://twangd.github.io/GMDP-549A-01.26FA/gmdp-504/ |
| `css/credit.css` | The credit line on every project page ("Tiansheng Wang · ArtCenter College of Design · 2026"): in the footer on scrolling pages, pinned to a corner on the full-screen posters | |
| `js/jellyfish.js` | Draws and animates the landing page's jellyfish live behind the page, as technical-drafting linework: one main jellyfish (`FRONT`) with drafting marks, and faint ones behind it (`GHOSTS`); those two tables at the top set where each sits, how big, which way it points and how strong its ink is | |
| `tools/` | Scripts that generated Project 3's graphics | |

### project-1/
- `index.html`: the poster page, including all styles
- `js/`: map data (`map-data.js`), drawing code and the poster animation (`poster.js`)
- `assets/`: terrain and depth data (JSON)

### project-3/
- `index.html`: the poster (Index melt over the Instruction drawing)
- `img/`, `melt/`: ink graphics and key frames made from the Part A photos
- `process/`: documentation page with the write-up for Part A and Part B
- `simulator/`: the instruction drawing simulator

### Preview locally
The pages load data with `fetch`, so open them through a local server and not by double-clicking.
In VS Code, install the **Live Server** extension, right-click an `index.html`, and choose **Open with Live Server**.

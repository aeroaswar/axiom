# AXIOM storefront — project handoff

Rebuilt on 2026-12-01 around one page per compound and an order that stays with the client; the owner approved replacing the earlier site with it. Read `design.md` before changing a page.

## Design requirements

- Keep the authentic AXIOM wordmark and the paper, limestone, charcoal and restrained bronze palette. The ground is one continuous light, lit by the light price list's bronze glow (top-right, and rising from the bottom-left); charcoal is ink, the primary button and the pens; bronze appears on hover.
- Clients should feel **calm** (`design.md`, genre Quiet). Sentence case, one thing to decide at a time, nothing moves but slow fades and the press of a button. Choosing a size in the catalogue moves nothing.
- Stone is real photography, never a gradient or a cut-out. The hero is one limestone scene (`assets/hero-retatrutide.webp`, made by `hero_photo.py`); the pen is never faded or redrawn, and the copy clears it at every width.
- Every compound uses its own stone photograph. Preserve all 70, with exact names, labels, quantities and dial artwork.
- 70 compounds in 88 lots, the same as the price list (`../business-proposal/axiom-pricelist-print.html`); `pricelist.py` stops the build on any difference in compounds, sizes, prices or categories. Compounds only: the three devices stay in `data.json` for other tools.
- One page per compound: photograph, class line, sizes, status, handling, verification, others in its pathway. Research Use Only: the page carries identity, status, handling and verification only. The dosage guide (`guide.py`) supplies the class line, storage and regulatory status; its summaries, cautions, half-life, route, doses, cadence, timing and protocols never reach the storefront, and `build.py` stops on wording that reads as human use.
- `/guide` (and `/guide/<compound>`) is only a redirect to the dosage guide's own address (`vercel.json`); the owner chose to keep the guide off this site. Nothing on the storefront links to it.
- All pens ship ready to use (the owner confirmed it), and the sprays are ready solutions. Nothing mentions vials, powder or mixing; the build fails on it.
- The listing is the Catalogue, never the Shop. English only. No prices, basket, plans, accounts, certificates, price list or mention of Indonesia.
- The order is a panel on every page with a bar that shows what is chosen. Clients set quantities, add their details and send one WhatsApp message (+62 812 857 3396); what they chose and typed is bold (`*…*`). Chosen sizes are kept in the browser; name, phone, address and notes are not. `../invoice/axiom-invoice-a4.html` reads this message: change `message()` in `app.js` and `waParse` there together.
- Addresses of the earlier site (`#/products/...`, `#/compounds/...`, `#/order?add=...`) lead to the same things (`moved()` in `app.js`).
- The top ribbon reads only "RUO · Research Use Only"; the footer carries the full research-use notice. Keep the footer compact: one small wordmark and one row of links.
- Text is at least 12px and 4.5:1, and controls are at least 44px.

## Files

| File | Purpose |
| --- | --- |
| `app.js` | The views (home, catalogue, compound, standard, FAQ, contact), routes and the order |
| `site.css` | The one stylesheet |
| `vercel.json` | The `/guide` redirect to the dosage guide; nothing else |
| `template.html` | The shell: header, footer, order panel, icons |
| `data.json` | Source product data, with prices and stock for other tools |
| `build.py` | Writes `index.html` and `data.js` from the above, the price list and the dosage guide |
| `guide.py`, `pricelist.py` | The dosage guide's facts without doses; the price list check |
| `hero_photo.py`, `card_photos.py` | The hero scene; the 640px photographs. Run after changing a photograph and commit the output |
| `tools/icons.py` | The tab, home-screen and Add to Dock icons, from the notched-X logo mark. Run after the mark changes and commit the output |
| `verify_stone.py` | Every compound has its own photograph |
| `package.py` | `AXIOM-storefront.html` (one file, about 17 MB) and the deployable ZIP |
| `artifact.py` | Stages `artifact/site` for the Claude Artifact |
| `qa/check-site.cjs` | Every lot and page, the WhatsApp message, the invoice, old addresses, wording and the calm rules at six widths |

`index.html` and `data.js` are generated: edits to them are overwritten, and CI fails if they differ from a rebuild.

## Build and verify

```sh
python3 build.py
python3 verify_stone.py
node --check app.js
python3 package.py
python3 serve.py            # in another terminal; threaded, as the plain server drops parallel photographs
node qa/check-site.cjs
AXIOM_TEST_URL="file://$PWD/AXIOM-storefront.html#/" node qa/check-site.cjs
```

If the port is already serving this project, reuse it. Verify a real HTTP response before sharing a preview, with a fresh query value. Inspect the rendered pages at desktop and phone as well as running the check. Playwright is found through `qa/browser.cjs`; screenshots go to `qa/latest/`, which git ignores.

## Claude Artifact

The storefront is published as a private Claude Artifact: https://claude.ai/artifact/XGKwxNkWwM2qR41G74qdiv. Republish it after changes: build, `python3 artifact.py`, then publish `artifact/site/index.html` to that URL with `root` set to `artifact/site` and the changed files from `artifact/publish.json` (152 files in all, one publish). Files left out are kept.

## Not verified

Purity, testing and cold chain claims come from the supplied reference and have not been independently verified. The original PNG masters in `assets/` are in Git LFS; the site uses the WebP files. Photographs of most compounds differ only by their label.

# AXIOM storefront: design language
Version 1.0 · 2026-12-01 · written with the app-genre skill. Read this before changing any page.

## 1. Genre
- User's job: find a compound, see its facts, pick a size and send the order on WhatsApp.
- Genre: **Quiet**. It is a task site for researchers; credibility is restraint.
- Feeling: **calm**. A client should never be hurried, shouted at or surprised: one thing to decide at a time, sentence case, room around everything, light that changes slowly.
- Borrow: Atmosphere, for the hero and its pace only: one full-bleed scene, and arrivals that fade slowly. Every other page stays Quiet.
- Platform: website. `apple-motion`, plus `apple-look` for type, colour and accessibility.

## 2. The gap we own
- The owned material is **stone**: every pen rests on real limestone or basalt, in photographs, never as a texture or gradient.
- Signature moment: the homepage hero, one limestone scene with the pen on it (`hero_photo.py`).
- Category leaders have not been studied for this version; do that before changing the gap.

## 3. Tokens
All in `site.css`'s `:root`.
| Token | Value | Meaning |
| --- | --- | --- |
| paper, stone, raise | `#efeee8`, `#e5dcd1`, `#f7f5ef` | page; hero and footer; order panel and fields |
| ink | `#1b1b16` | text, primary button, chosen size |
| muted | `#57524a` | secondary text, at least 4.5:1 on all three grounds |
| bronze | `#7a5a35` | hover on things that can be acted on |
- One continuous light: nothing jumps from light to dark. There is no dark mode: a known gap.
- Errors are said in words beside the field, never by colour alone.
- Type: Inter, weights 400, 500 and 600. 12, 14, 16, 20, 24 and 32px in rem, plus display sizes. The skill's house default, Geist, is not used: Inter and the drawn wordmark are the brand. Tracking follows size.
- Space 8, 16, 24, 32, 48, 72. Square corners. One set of line icons. Targets at least 44px.
- Glass on the header only.

## 4. Motion
Quiet tokens: press scales to 0.97 in 100ms, colours ease in 200ms, a page arrives with a 420ms fade, a photograph with 500ms, and the photograph beside a pathway cross-fades in 360ms. Nothing else moves, and choosing a size moves nothing. Back returns to the same place. Reduced motion: no fades, opacity for the press. Reduced transparency: a solid header. More contrast: darker secondary text and lines.

## 5. Voice
Calm, exact, plain. English only; "Catalogue", never "Shop"; no prices.
1. Empty: "Nothing chosen yet. Tap a size to add it."
2. Not found: "Nothing matches “zzzz”. Check the spelling, or search by abbreviation."
3. Copy failed: "This browser did not allow copying. Use Send request."
4. Sent: "WhatsApp is opening with your request. Press send there to place it."
5. Missing detail: "Add your name."

## 6. Designed states
| State | Where | Action |
| --- | --- | --- |
| Empty | the request panel shows only "Nothing chosen yet" and the way to the catalogue; a search that finds nothing | open the catalogue; show all compounds |
| Loading | photographs show their stone colour, then fade in | none |
| Error | a missing name or confirmation, said beside it | the field takes focus |
| Win | the order is ready: one line under the button | press send in WhatsApp |

## 7. The path
1. **Find.** Pathways with one photograph each and every compound as a row: name, what it is, sizes. Search filters as you type; the address keeps it.
2. **Decide.** One page per compound. Photograph, name, one sentence, sizes; then evidence, handling, verification.
3. **Request.** Tap a size anywhere. The bar shows what is chosen; the panel ("Your request") takes quantities and details in grouped rows and sends them with "Send request", which opens WhatsApp.

## 8. Layout (apple-look, `layout.md`)
- Regular width (over 700px): one label column and one content column on reading pages; picture beside choice. Compact: one column.
- The first thing to act on is on the first screen. Page titles are said once. Running text stays under 40rem.
- Photographs of most compounds differ only by their label, so they are shown one per pathway, not as a grid.

## 9. Out of bounds
Capitals for labels, a promotion beside a choice, controls laid over a photograph before they are needed, numbers that count nothing (only the pathways are numbered, as in the price list), bronze as decoration, gradients on surfaces, hover zoom, entrance animation, emoji, purple, a second accent, pens cut out and floated on a background.
One kept exception: the order sheet's faint bronze glow, which the owner asked to keep from the certificate sheet.

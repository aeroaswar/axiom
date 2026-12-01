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
| Token | Value | Meaning |
| --- | --- | --- |
| canvas | `#efeee8` paper, `#e5dcd1` limestone | background |
| ink | `#1b1b16` | text, primary button, selected size |
| muted | `#4c473e` on limestone, `#666259` on paper | secondary text, at least 4.5:1 |
| accent | `#7a5a35` on light, `#c3a078` on charcoal | only what can be acted on, or is current: links, hover, focus, the current page |
- Errors are said in words beside the field, never by colour alone.
- **One continuous light.** Header, page, closing band and footer are paper or limestone; charcoal is kept for ink, the primary button and the pens, so nothing jumps from light to dark. The closing band appears only on reading pages, never where people choose. There is no dark mode: a known gap, as the photographs set a light ground.
- Type: Inter, weights 400, 500 and 600 (700 on the WhatsApp button). Sizes are `typescale.py`'s 12, 14, 16, 20, 24, 32 and 44px, in rem, plus hand-set display sizes. The build snaps `base.css` to it and stops if a sheet leaves it. The skill's house default, Geist, is not used: Inter and the drawn wordmark are the brand.
- Tracking follows size: −0.045em the hero, −0.04em page titles, −0.03em headings, −0.015em small headings, 0 on labels. Labels, buttons and navigation are in sentence case, not capitals.
- Square corners. One icon set (the line icons in `index.html`).
- Targets are at least 44px (footer links are 32px with a mouse).
- Glass on the header only. Content surfaces are solid.

## 4. Motion
Quiet tokens: default 1.0 / 0.30, no momentum, no win. In practice: press scales to 0.97 in 100ms, colours ease in 200ms, a page arrives with a 420ms fade and a photograph with 600ms, and nothing else moves. Going back returns to the same place on the page. Reduced motion: opacity instead of scale. Reduced transparency: a solid header. More contrast: darker secondary text and lines.

## 5. Voice
Calm, exact, plain. English only; "Catalogue", never "Shop"; no prices.
1. Empty: "Nothing saved yet. Tap the bookmark on a product to keep it here."
2. Not found: "Nothing matches “zzzz”. Check the spelling, or search by abbreviation."
3. Error: "This page did not load. Your order choices are safe. Check your connection, then try again."
4. Sent: "WhatsApp is opening with your order. Press send there to place it."
5. Missing detail: "Add your name."

## 6. Designed states
| State | Where | Action |
| --- | --- | --- |
| Empty | catalogue search and filters, saved, order sheet | one button, or tap a size |
| Loading | page change: the page dims after a quarter second; photographs show their stone colour | none |
| Error | a page that fails to load | Try again |
| Win | order sent: one line under the button, no celebration | press send in WhatsApp |

## 7. The path
1. **Find.** The catalogue shows three large photographs a row with the name, what it is and its sizes. Results change as you type; the address keeps the search.
2. **Decide.** A product is one view: photograph, name, one sentence on what it is, sizes, one button. Facts follow underneath, then handling.
3. **Order.** Order opens the form with that size added. Cards and product pages say what is already in the order.

## 8. Out of bounds
Capitals for labels, a promotion beside a choice, controls laid over a photograph before they are needed, numbers that count nothing (only the pathways are numbered, as in the price list), bronze as decoration, gradients on surfaces, hover zoom, entrance animation, emoji, purple, a second accent, pens cut out and floated on a background.
One kept exception: the order sheet's faint bronze glow, which the owner asked to keep from the certificate sheet.

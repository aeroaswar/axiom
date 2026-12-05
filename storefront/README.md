# AXIOM storefront

A static showcase of 70 research compounds in 88 lots, ordered on WhatsApp. No framework, no Node build.

- **Catalogue:** one stone photograph per pathway, then every compound with what it is and its sizes. Tap a size to add it.
- **Compound:** one page with the photograph, class line, sizes, status, handling and verification. Research Use Only: no summaries, cautions, route or half-life from the dosage guide.
- **Order:** a panel on every page; quantities, details and one WhatsApp message. The invoice builder reads that message.

```sh
python3 build.py && python3 verify_stone.py
python3 serve.py             # http://127.0.0.1:8765/
node qa/check-site.cjs
python3 package.py           # AXIOM-storefront.html and AXIOM-storefront.zip
```

Edit `app.js`, `site.css`, `template.html` and `data.json`. Working rules are in `CLAUDE.md`, the design language in `design.md`, the history in `QA.md`. The site before this one is in git history (commit d9d6ef2).

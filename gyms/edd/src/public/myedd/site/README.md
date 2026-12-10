# Live-site stylesheets

These files are the stylesheets and the icon font a myEDD page loads, saved from a
browser copy of the live page and served unchanged. The gym links them in the same
order as the live page, so its components get the same cascade.

| File | Live address |
| --- | --- |
| `cagov.core.css`, `colorscheme-oceanside.css`, `CaGov.ttf` | `/sfsites/c/resource/ca_web_library/...` (California State Web Template) |
| `source_sans_pro.css`, `bree_serif.css`, `public_sans.css` | `/sfsites/c/resource/edd_fonts/...` |
| `dropdown_ovrrides.css`, `custom_lightning_input_css.css` | `/resource/<stamp>/...`, loaded by the dropdown component after first render |
| `siteforce-app.css`, `siteforce-fonts.css` | the Experience Cloud app stylesheet and its font sheet |
| `head-1.css`, `head-2.css` | the inline `<style>` blocks of the page head, in order, before and after the app stylesheet |

Logos, the favicon and three small icons are stand-ins drawn for the gym. They are in
`src/public/images.ts` and `src/sites/myedd-lwc.tsx`.

To refresh these files, unpack a new saved page with `scripts/unpack-webarchive.py`
and copy the matching files over. `scripts/layout-diff.ts` then shows any element
whose box or computed style moved.

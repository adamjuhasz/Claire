# Files served under `/DIAE/App_Themes/EDDTheme/`

SDI Online pages load their styles, scripts and fonts from this folder. The
paths match the one saved live page (`NewAccountRegOptions.aspx`, 2026). The
content comes from two kinds of source.

## Public files, copied unchanged

| File | What it is | Licence |
| --- | --- | --- |
| `css/cagov.core.css`, `css/cagov.font-only.css`, `css/colorscheme-oceanside.css`, `js/cagov.core.js` | California State Template v5.0.3 (Dec 13, 2018), from the State's public CDN | MIT |
| `fonts/CaGov.woff`, `fonts/CaGov.ttf` | State Template icon font | MIT (with the template) |
| `js/libs/jquery-3.2.1.min.js` | jQuery 3.2.1 | MIT |
| `js/libs/jquery-migrate-3.0.1.js` | jQuery Migrate 3.0.1 | MIT |
| `js/libs/modernizr-2.0.6.min.js` | Modernizr 2.0.6 custom build | MIT and BSD |
| `fonts/source-sans-pro-latin-*.woff2` | Source Sans Pro 400 and 700, Latin subset | SIL Open Font License 1.1 |

The live page names the template files but not their version. 5.0.3 is a
guess: it is the release whose class names and markup match the saved page.
The live page loads Source Sans Pro from Google Fonts; the gym serves the same
faces itself (`css/source-sans-pro.css`) so a page draws the same offline.

## Stand-ins, written for the gym

EDD's own files are not public and no web archive holds a copy. These were
written from scratch. Each one says so in its first lines.

| File | Stands in for | How it was made |
| --- | --- | --- |
| `css/edd.custom.css` | EDD's `edd.custom.css` | Sizes, gaps and colours measured from EDD's SDI Online tutorial screenshots (a 1280px wide page) |
| `css/processbar.css` | EDD's `processbar.css` (the step bar) | Same |
| `js/edd.custom.js` | EDD's `edd.custom.js` | Enter presses the page's main button |
| `js/edd.nav.custom.js` | EDD's `edd.nav.custom.js` | The "Confirm Navigation" dialog for links that leave SDI Online |
| `js/edd.sessionTimeout.js` | EDD's `edd.sessionTimeout.js` | The "Automatic Log Out Warning" dialog; the 25 and 30 minute limits are the live page's |
| `js/webforms.js` | The scripts ASP.NET serves from `WebResource.axd` | Focus on load and the helpers the page markup calls |
| `js/libs/modernizr-extra.min.js` | A file of that name on the live page | Empty |

Class names in the stand-in style sheets are the live site's where the saved
page shows them (`button`, `mb20`, `button-width-auto`, `col-xxs-12`,
`panel-understated`, `panel-error`, `NavigationURL`, `utility-links`). The
rest are the gym's own.

Images under `images/` are not files: `sites/diae-assets.ts` answers those
addresses with the gym's stand-in logos.

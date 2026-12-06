# Fonts

Self-hosted so the app looks the same online and offline, and so it makes no
third-party request. Both families are variable fonts under the SIL Open Font
Licence 1.1; the full licence for each sits beside it in this folder.

| File | Family | Weights | Subset | Size |
|---|---|---|---|---|
| `hubot-sans-latin.woff2` | Hubot Sans | 500–800 | latin | 47 KB |
| `hubot-sans-latin-ext.woff2` | Hubot Sans | 500–800 | latin-ext | 18 KB |
| `commissioner-latin.woff2` | Commissioner | 400–700 | latin | 36 KB |
| `commissioner-latin-ext.woff2` | Commissioner | 400–700 | latin-ext | 30 KB |

131 KB in total, and a phone normally downloads only the two `latin` files
(83 KB): the `latin-ext` pair carries Polish, Czech, Turkish and the like, and
the browser fetches it only when a dive site name actually needs those glyphs.

Hubot Sans sets headings and every number; Commissioner sets body and UI text.
Chivo Mono is named in the Stitch design system but nothing in the app uses a
monospaced face, so it is not shipped.

Taken from Google Fonts (Hubot Sans v5, Commissioner v24). To refresh, request
the same `css2` URL with a current browser user-agent and replace the files:

    https://fonts.googleapis.com/css2?family=Hubot+Sans:wght@500..800&family=Commissioner:wght@400..700

The `unicode-range` values in `css/styles.css` must stay in step with whatever
subsets you take.

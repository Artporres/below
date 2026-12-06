# Prompts para Stitch — sistema de diseño de DiveLog

Stitch genera **pantallas**, no un documento de tokens. Para sacar un sistema de
diseño lo que funciona es pedirle primero una pantalla de *style guide* (la
"fuente de la verdad" visual) y después las pantallas reales que lo ejercitan.
Por eso aquí hay un prompt principal y cinco de seguimiento, pensados para
pegarse en orden en la misma sesión de Stitch.

Los prompts están en inglés porque estas herramientas responden bastante mejor
así. El contenido de las pantallas (textos de ejemplo) también va en inglés para
que coincida con la app ya construida.

**Modo recomendado:** Experimental / high fidelity, formato móvil (390×844).

---

## Prompt 1 — Foundations (pégalo primero)

```
Design a visual foundations / style guide screen for "DiveLog", a personal
scuba diving logbook app for mobile.

WHO IT IS FOR
A recreational diver logging a dive right after surfacing: on a boat deck, in
bright sun, salt on their hands, one-handed, often tired. The app replaces a
paper logbook. It is personal, not social — no feeds, no likes, no profiles.

THE FEELING I WANT
A premium outdoor instrument. Think a dive computer crossed with a well-made
field notebook — precise, calm, legible, built for the water. Deep ocean, not
corporate SaaS. Explicitly avoid: generic admin dashboard, purple startup
gradients, playful rounded mascot style, stock "fitness app" look.

COLOR — dark theme is the primary theme. Use exactly these values:
  Background deepest   #040c18
  Background base      #071326
  Surface (cards)      #0d1f38
  Surface raised       #122845
  Surface highest      #19355a
  Hairline borders     rgba(126,178,222,0.14)
  Text primary         #eaf3fb
  Text secondary       #9db4cd
  Text muted           #67819c
  Accent aqua          #2fd9c5   (primary action, key numbers)
  Accent aqua deep     #14a899   (gradient end on primary buttons)
  Data azure           #4aa8ff
  Data coral           #ff7a6b
  Data sun             #ffc46b
  Data violet          #a98bff
Also show a light theme ("Daylight") on the same screen, for use on a sunny
boat: background #eef4fa, surface #ffffff, text #0a2238, accent #0a9a99.
The four data colors exist to separate categories in charts — show them as a
categorical palette and state what each is for.

WHAT TO PUT ON THE CANVAS
1. Color: swatches for both themes, each labelled with its hex and its role.
2. Typography: a type scale of exactly 8 steps, from a 12px uppercase label with
   wide letter-spacing up to a 30px display number. For each step give the name,
   size in px, weight, line height and letter-spacing. Use a clean geometric or
   neutral sans. Critically: show a separate treatment for NUMERIC DATA (depth,
   duration, temperature) — tighter tracking, heavier weight, tabular figures —
   because this app is mostly numbers, and show how a unit ("m", "min", "°C")
   sits next to its number as a smaller, dimmer suffix.
3. Spacing and radii: a 4px-based spacing scale, and corner radii of 8 / 12 / 16
   / 22 / full-pill, each shown on a real element.
4. Elevation: three levels, as subtle shadows on dark navy. Keep them restrained.
5. Iconography: a 20px line-icon set at 1.8px stroke, rounded caps — descent
   arrow, depth gauge, stopwatch, tank, wetsuit, map pin, globe, wave, fish,
   buddy, calendar, camera, filter, search.
6. Buttons: primary (aqua gradient, pill, 44px tall), secondary ghost, danger,
   small size, and an icon-only round button — each in rest, pressed and
   disabled.
7. Form controls: text field, number field with unit suffix, date field,
   select, textarea, and a wrapping group of selectable pills (how the user
   picks dive type: Shore / Boat / Drift / Night / Wreck / Deep / Reef) in both
   unselected and selected states. Show a field in its error state with the
   message below it.
8. Feedback: a toast, a confirm dialog, and an empty state.

HARD CONSTRAINTS
- Mobile-first, 390px wide. Every tappable thing is at least 44×44px.
- Body text never below 14px; secondary text never below 12px.
- Text on the dark surfaces must clear WCAG AA (4.5:1) — check the muted greys.
- Flat and precise: no glassmorphism, no neon glow, no decorative photography.
  One subtle radial depth glow behind the primary card is the only flourish.
- Annotate every token with its name and value. This screen is documentation,
  not a marketing page.
```

---

## Prompt 2 — Dashboard

```
Using the DiveLog design system from the previous screen, design the Home
screen for mobile.

Top: a compact app bar with the DiveLog mark and a settings icon.

Below it, a featured card for the most recent dive: the eyebrow "LATEST · DIVE
#25", the site name "Sail Rock" as the headline, "28 Nov 2026 · Koh Tao,
Thailand" beneath, and a row of three metrics divided by a hairline — 37.1 m max
depth, 47 min duration, 25 °C water. A chevron opens it.

Then a grid of six stat tiles, two per row, each with a small line icon, an
uppercase label, a large number with its unit, and a quiet sub-line:
  Dives 25 "logged so far" · Bottom time 19.3 h "1160 minutes" ·
  Max depth 41.6 m "personal record" · Avg depth 27.1 m "46 min average" ·
  Dive sites 8 "4 countries" · Last dive "28 Nov" / "8 days ago"

Then a full-width primary button "Log a dive" with a plus icon.

Then "Recent dives" with a "See all" link, and three list rows. Each row: a
rounded square badge showing "DIVE" above the number, then the site name with a
meta line of date · country · dive type, then right-aligned depth in aqua with
duration below in muted grey.

Bottom: a four-item tab bar — Home, Logbook, Sites, Stats — with line icons,
the active item in aqua with a short indicator bar at the top edge.

The numbers are the hero of this screen. Make them unmistakably the first thing
the eye lands on.
```

---

## Prompt 3 — Log a dive (el formulario)

```
Using the same design system, design the "Log a dive" form for mobile.

The promise of this screen is speed: only four fields are required, and the
subtitle under the title says "Only four fields are required".

Group the fields into labelled cards with uppercase section legends:
  THE DIVE — dive site (a text field with an autocomplete dropdown showing a
    matching saved site "Blue Hole / Dahab, Egypt" plus a "Create 'blue'" row),
    country and region side by side, date and dive number side by side, max
    depth and duration side by side, then dive type as a wrapping pill group.
  PROFILE & CONDITIONS — avg depth, water temp, visibility in a three-up row,
    then start time.
  EQUIPMENT — tank as pills (Air / Nitrox), suit as pills, weight.
  PEOPLE — buddy, dive centre, certification.
  NOTES — marine life and personal notes as textareas.
  PHOTOS — a thumbnail grid with a dashed "Add" tile.

Show the max depth and duration fields in their error state, outlined in coral
with the message "Enter a depth between 0 and 350 m" below.

End with a sticky row: a ghost "Cancel" and a wide primary "Save dive".

The required fields must feel lighter than the optional ones — the diver should
be able to save after four taps and ignore the rest.
```

---

## Prompt 4 — Logbook y filtros

```
Using the same design system, design the Logbook screen for mobile: a pill-
shaped search field with a magnifier, a horizontally scrolling row of filter
pills (Filters · 1, Newest, Oldest, Deepest, Longest) with the active one in
aqua, an expanded filter panel below holding country and dive type selects plus
a from/to date range and a "Clear filters" button, a quiet result count
"9 of 25 dives", and a list of dive rows.

Also show the empty result state: "No dives match" with a short line of help and
a button to clear everything.
```

---

## Prompt 5 — Estadísticas

```
Using the same design system, design the Stats screen for mobile, built only
from simple DOM-friendly charts — no 3D, no heavy chart-library look.

Include: a grid of six stat tiles; a "Personal records" pair of rows (deepest
dive, longest dive) each opening a dive; a "Dives per month" card with year
toggle pills and twelve vertical bars in an aqua gradient, each bar labelled
with its value above and a three-letter month below; a "Dives per year" card and
a "Depth distribution" card (bands 0–10, 10–20, 20–30, 30–40, 40+ m) drawn as
horizontal bars with the label and value on one line and a thin track beneath;
"Dives by type" and "Dives by country" cards using the same horizontal bars in
the azure, violet and sun data colors.

The bars must read clearly at a glance with no gridlines and no axis clutter.
Show what a zero value looks like.
```

---

## Prompt 6 — Detalle de inmersión y de punto

```
Using the same design system, design two screens.

(A) Dive detail: a hero card with "DIVE #12", the site name, the full date and
location, and a row of chips (dive type, "Nitrox 32%", suit, buddy). Below it
three large metric tiles — max depth, duration, avg depth — then cards of
key/value rows grouped as Conditions, Equipment, People and Dive site, then the
marine life and notes as flowing text, then a photo grid. Rules: any field the
diver left empty is omitted entirely, never shown blank or as a dash. The app
bar carries edit and delete icons.

(B) Dive site detail: a hero with "DIVE SITE", the site name and its region, and
chips for the dive count and last visit; three metric tiles (dives, max depth,
bottom time); a location card; and a list of the dives logged there, each row
titled by its date. End with a primary "Log a dive here".
```

---

## Variante: dejar que Stitch explore

Si en vez de formalizar la identidad actual prefieres ver alternativas, sustituye
el bloque **COLOR** del prompt 1 por esto y deja el resto igual:

```
COLOR — propose the palette yourself. Constraints: dark-first, built on deep
ocean navy, with a single high-chroma accent for primary actions and key
numbers, plus four distinguishable categorical colors for charts that stay
legible on a dark navy surface and remain distinguishable for red-green color
blindness. Give me three palette options side by side, each labelled with hex
values and the reasoning in one line.
```

---

## Qué traer de vuelta al código

Lo que salga de Stitch se aplica casi todo en `css/styles.css`, que ya está
montado sobre variables CSS — cambiar los tokens cambia la app entera:

- Los colores viven en `:root` y en `[data-theme="light"]`.
- Los radios son `--r-xs` … `--r-pill`.
- **Lo que de verdad hace falta arreglar:** la escala tipográfica. Ahora mismo
  hay 26 tamaños de fuente distintos repartidos por la hoja de estilos, puestos
  a ojo. Si Stitch devuelve una escala de 8 pasos con nombre, ese es el mayor
  arreglo real que puedes meter: definirla como variables y sustituir los 26
  valores sueltos por esos 8.

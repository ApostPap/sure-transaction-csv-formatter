# Design system — "Athens Wayfinding"

<!-- Visual world chosen via impeccable new-work (seed key 03182913, assigned
     grounded direction #7). Mode: Operate. -->

The interface is built in the grammar of the Athens Metro signage program:
civic wayfinding on a light concourse ground. Signage panels carry identity
and structure; the task always reads in seconds, like a sign.

## Scene

A quick ad-hoc task — a statement arrives, the user converts it in thirty
seconds on whatever device is at hand, usually in daylight. Hence a light
ground with high-authority signage color, never a dark theme.

## Palette

| Token | Value | Role |
|---|---|---|
| `--concourse` | `#F1F2EE` | page ground (painted station wall) |
| `--panel` | `#FFFFFF` | mounted panels (cards, table, toolbar) |
| `--panel-2` | `#F7F8F5` | zebra rows, quiet fills |
| `--rule` | `#D8DBD2` | hairlines, panel borders |
| `--ink` | `#14171A` | primary text on light |
| `--ink-soft` | `#565D66` | secondary text on light |
| `--sign-blue` | `#173A8C` | THE color: signage band, info panels, table header, selection |
| `--sign-blue-deep` | `#122F73` | blue hover/active |
| `--on-blue-soft` | `#BFC9E9` | secondary text on blue (tinted, never gray) |
| `--exit-green` | `#00854D` | the ΕΞΟΔΟΣ action (download), credits |
| `--exit-green-deep` | `#006B3E` | green hover |
| `--alert-red` | `#C1121F` | debits, service-notice header |
| `--safety-yellow` | `#F7C600` | platform-edge bands, focus outlines — never text |

Color strategy: Committed. Sign blue owns whole regions (header band, summary
panel, table header); yellow and green are functional signals only.

## Type

Fira Sans (Frutiger lineage — the wayfinding family; full Greek support) for
everything; Fira Sans Condensed SemiBold for signage caps; Fira Mono for
data (amounts, dates, IBAN) only. Fixed rem scale ≈1.2: 11 (signage caps
floor) / 12 / 13 / 14 (base) / 16 / 20 / 25 / 34px. No fluid clamp, no
display font in labels. Fonts are self-hosted via @fontsource — the privacy
claim must survive a network-tab check, so no third-party font CDN.

Signage caps (Condensed, tracked, uppercase) are the world's voice. They are
fully localised: English locale shows English caps (EXIT, ATTENTION,
ACCOUNT…), Greek locale shows Greek caps (ΕΞΟΔΟΣ, ΠΡΟΣΟΧΗ, ΛΟΓΑΡΙΑΣΜΟΣ…) —
user decision, July 2026. Greek caps strings are stored pre-uppercased and
accent-free in `src/i18n.ts`; never uppercase Greek via CSS alone. Body copy
is sentence case.

## Components

- **Signage band**: full-width sign-blue strip; white roundel "K" + wordmark;
  privacy notice as an official sign (lock pictogram, bilingual).
- **Route diagram**: the three-step journey (Export → Convert → Import) drawn
  as a metro line with station dots and a "ΒΡΙΣΚΕΣΤΕ ΕΔΩ / you are here"
  marker that advances with app state. This replaces step cards.
- **Platform dropzone**: white panel, safety-yellow platform-edge band along
  the bottom; blue arrow-down pictogram square.
- **Panels**: white, 1px `--rule` border, 6px radius, shadow `0 2px 10px
  rgba(20,23,26,.07)` (mounted-sign depth, offset + blur).
- **Primary action**: the ΕΞΟΔΟΣ / Exit sign — exit-green panel button, white
  arrow pictogram, names its action ("Download CSV · N rows").
- **Segmented control / inputs**: rectangular, familiar affordances; selected
  = filled sign blue; focus = 2.5px safety-yellow outline.
- **Timetable**: the transaction table; sign-blue header strip with bilingual
  column caps, zebra rows in `--panel-2`, amounts in Fira Mono
  (credits green with +, debits red), category as plain small caps text.
- **Service notice (error)**: red header band naming the problem, white body
  naming the recovery. Never a colored border-left callout.
- **Mapping panel (ΑΝΤΙΣΤΟΙΧΙΣΗ)**: for non-Piraeus files — a panel with a
  sign-blue header strip, a `--panel-2` controls row (skip counts, header
  toggle, date order), and a preview grid whose column headers hold the
  field selects; mapped columns tint `rgba(23,58,140,.05)`.
- **Caution strip (ΠΡΟΣΟΧΗ)**: safety-yellow band with ink text and a 2px
  ink top rule — the platform-edge yellow used as a message. For "action
  needed", never for errors (errors are red service notices).

## Motion

Operate rules: 150–250ms, state only, no page-load orchestration. The one
authored moment: on successful parse, the ΒΡΙΣΚΕΣΤΕ ΕΔΩ marker slides in at
the next station (220ms, `marker-advance`), the station dot's yellow ring
eases in, and the results fade up as a single unit. `prefers-reduced-motion`
disables all of it.

Contrast notes settled by the build: positive amounts use
`--exit-green-deep` (the base green fails 4.5:1 on zebra rows); text on
green/red/blue panels is full-opacity white or the tinted `--on-blue-soft`,
never white at reduced opacity.

## Prohibitions (category defaults this world refuses)

Gradient text; glassmorphism; icon+heading+text card grids; hero-metric
tiles; tracked eyebrow over every section; pill chip clouds; dark theme;
neon accents; per-row stagger choreography.

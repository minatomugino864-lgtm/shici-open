# Design system

Shici is not a generic dashboard. The public version keeps the original paper,
ink, marker and hand-drawn language while using original project assets only.

## Principles

- **Paper, not chrome:** warm paper is the canvas; cards are drawn on it rather
  than floating as generic SaaS surfaces.
- **Dictionary as a reading surface:** type, measure and examples are designed
  for sustained reading after the answer.
- **One decisive action:** wrong-answer feedback includes a direct review slider
  and a clear next action.
- **Playful but legible:** rounded controls and crayon accents never displace
  labels, contrast or touch targets.
- **Local ownership:** no visual pattern implies cloud-only features.

## Design tokens

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#fff7db` | page and control fill |
| `--paper-strong` | `#fff3c5` | emphasis surface |
| `--accent` | `#0350d1` | ink, outline, primary action |
| `--pink` | `#ffa8c2` | secondary mark, wrong-answer line |
| `--yellow` | `#ffc214` | highlight and review emphasis |
| `--pale-blue` | `#7ac4fc` | future/informational accent |
| `--green` | `#2ead66` | correct and mastered |
| `--red` | `#d54069` | destructive language, not error body text |
| `--line` | `rgba(3, 80, 209, 0.28)` | quiet dividers |

## Typography

- Chinese UI: **ZCOOL KuaiLe**, weights 400. OFL 1.1.
- English headword/numerals: **Mali SemiBold**, weight 600. OFL 1.1.
- Long English definitions/examples: Avenir Next / Helvetica Neue system stack.
- Body copy: minimum 15–16 px on mobile; fine print 12–13 px and never the only
  carrier of a critical action.

## Spacing and shape

- Base spacing: 4 px; common gaps 8, 12, 16, 24.
- Card radius: 14 px.
- Pill controls: full radius; minimum height 40–44 px.
- Mobile content width: up to 680 px, 14–18 px side padding.
- Desktop frame: max 760 px, height ≤ 940 px with a soft paper surround.

## Components

### Study card

- centered headword with a spoken-audio control;
- four answers, 52 px minimum height;
- correct, incorrect and muted states;
- no decorative illustration competes with the target word.

### Review slider

- range 0–5;
- labels “不再复习” and the fastest configured interval;
- current plan title appears above;
- labels stay readable at 390 px.

### Dictionary

- translation summary first;
- numbered senses with part-of-speech pill;
- English explanation before example;
- example and phrase rows are collectible;
- imported HTML is visually secondary to structured content.

### Bottom navigation

- four equal destinations;
- safe-area padding;
- active state uses tint plus a low-contrast paper-blue fill;
- no unsaved-sync badge because there is no remote auto-sync requirement.

## Motion

- 140–220 ms easing;
- study-card horizontal entry;
- toast and sheet rise;
- all motion removed under `prefers-reduced-motion`.

## Accessibility

- all controls are buttons/labels with accessible names;
- visible focus ring;
- status text is not color-only;
- touch targets at least 40 px in practical use;
- current page uses `aria-current`;
- native selects and numeric inputs remain keyboard accessible;
- contrast should be rechecked after any palette change.

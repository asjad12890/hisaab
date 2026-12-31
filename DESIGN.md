---
name: Hisaab
description: A personal money ledger painted like a Pakistani truck, kept clean.
colors:
  lacquer-ground: "#0E1316"
  lacquer-well: "#0A0F11"
  lacquer-panel: "#161D21"
  lacquer-panel-raised: "#1D262B"
  hairline: "#243036"
  hairline-strong: "#32424A"
  bone: "#F2EADB"
  bone-muted: "#9BA5A9"
  bone-faint: "#66737A"
  emerald-jewel: "#0C6B4E"
  emerald-ink: "#5ED3A5"
  vermilion-jewel: "#A6371F"
  vermilion-ink: "#FF8A70"
  gold-jewel: "#C08A28"
  gold-ink: "#E8B954"
  gold-dark: "#1A1206"
  peacock-jewel: "#0B6680"
  peacock-ink: "#45C3DE"
  chart-in: "#25A97A"
  chart-out: "#EE6248"
typography:
  display:
    fontFamily: "Rozha One, Georgia, serif"
    fontSize: "clamp(2.6rem, 12vw, 3.4rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontFeature: "lnum"
  headline:
    fontFamily: "Rozha One, Georgia, serif"
    fontSize: "1.85rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.005em"
  title:
    fontFamily: "Rozha One, Georgia, serif"
    fontSize: "1.55rem"
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  body-strong:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 800
    letterSpacing: "-0.005em"
  label:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 700
  amount:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.98rem"
    fontWeight: 800
    fontFeature: "tnum"
rounded:
  panel-lg: "20px"
  panel: "14px"
  control: "12px"
  inner: "10px"
  sheet: "24px"
  pill: "999px"
spacing:
  hair: "4px"
  xs: "8px"
  sm: "10px"
  md: "14px"
  gutter: "16px"
  block: "22px"
components:
  button-primary:
    backgroundColor: "{colors.gold-ink}"
    textColor: "{colors.gold-dark}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "46px"
  button-secondary:
    backgroundColor: "{colors.lacquer-panel-raised}"
    textColor: "{colors.bone}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "46px"
  button-danger-armed:
    backgroundColor: "{colors.vermilion-jewel}"
    textColor: "{colors.bone}"
    rounded: "{rounded.control}"
    height: "46px"
  fab:
    backgroundColor: "{colors.gold-ink}"
    textColor: "{colors.gold-dark}"
    rounded: "{rounded.pill}"
    size: "52px"
  jewel-in:
    backgroundColor: "{colors.emerald-jewel}"
    textColor: "{colors.bone}"
    rounded: "{rounded.panel}"
    padding: "14px 16px 15px"
  jewel-out:
    backgroundColor: "{colors.vermilion-jewel}"
    textColor: "{colors.bone}"
    rounded: "{rounded.panel}"
    padding: "14px 16px 15px"
  jewel-debt:
    backgroundColor: "{colors.gold-jewel}"
    textColor: "{colors.gold-dark}"
    rounded: "{rounded.panel}"
    padding: "14px 16px 15px"
  trip-strip:
    backgroundColor: "{colors.peacock-jewel}"
    textColor: "{colors.bone}"
    rounded: "{rounded.panel}"
    padding: "12px 14px"
  list-row:
    backgroundColor: "{colors.lacquer-panel}"
    textColor: "{colors.bone}"
    padding: "11px 14px"
    height: "60px"
  input:
    backgroundColor: "{colors.lacquer-well}"
    textColor: "{colors.bone}"
    rounded: "{rounded.control}"
    padding: "11px 14px"
    height: "46px"
  chip:
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "38px"
  chip-selected:
    backgroundColor: "{colors.gold-ink}"
    textColor: "{colors.gold-dark}"
    rounded: "{rounded.pill}"
  filter-chip-selected:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.lacquer-ground}"
    rounded: "{rounded.pill}"
  sheet:
    backgroundColor: "{colors.lacquer-panel}"
    textColor: "{colors.bone}"
    rounded: "{rounded.sheet}"
    padding: "8px 18px 0"
  toast:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.lacquer-ground}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
---

# Design System: Hisaab

## Overview

**Creative North Star: "Truck-Art Lacquer, Kept Clean"**

Hisaab borrows the materials of a Pakistani painted truck (deep lacquer, solid jewel enamel, gold fringe, coloured tape) and uses them with a ledger's restraint. Every money role is a flat painted panel on a dark lacquer ground, never a gradient. Ornament is rationed to three named devices, so the screen still reads at a glance on a phone in the evening or mid-trip.

The interface is dense but calm. It is a single column at most 560px wide, with one display face for the figures that matter and a tabular sans for everything else. Amounts sit right-aligned in one numeric column. Status is carried by form as well as colour: debt state is a line (solid, dashed, struck), and the month calendar uses dot size.

It rejects the fintech gradient balance card and the pastel budgeting app.

**Key Characteristics:**
- Dark lacquer ground with solid jewel panels for the four money roles.
- Rozha One sign-painter numerals for headline figures; Manrope with tabular figures for all other text.
- Three ornaments only: gold jhalar fringe, 1px pinstripe inset, chamak-patti tab tape.
- Thumb-first: + docked in the tab bar centre, forms in bottom sheets with sticky actions.
- State carried by form (line style, dot size, strike-through), not colour alone.

## Colors

The palette is a deep blue-black lacquer with warm bone text and four saturated jewel enamels, each owning one money role.

### Primary
- **Truck Gold** (gold-ink): the only accent that means "act" or "you are here". Used for primary buttons, the + button, the selected chip, the active tab, focus rings, the caret, links and the balance label. On a gold fill, text is always Gold Lacquer Dark (gold-dark).
- **Gold Jewel** (gold-jewel): the painted enamel of the debts role ("Owed to you" tile), with gold-dark text. It is deeper than Truck Gold so the tile reads as enamel, not as a button.

### Secondary
- **Emerald Jewel** (emerald-jewel): the money-in panel and the "In" segment of the entry form. **Emerald Ink** (emerald-ink) is its on-dark form, used for positive amounts, in-icons and tinted icon wells.
- **Vermilion Jewel** (vermilion-jewel): the money-out panel, the "Out" segment, an armed destructive button and a person you owe. **Vermilion Ink** (vermilion-ink) is its on-dark form, used for error text, negative balances and "you owe" amounts.

### Tertiary
- **Peacock Jewel** (peacock-jewel): trips. Used for the trip strip, trip cards, the trip wallet panel and the "Group" segment. **Peacock Ink** (peacock-ink) is used for trip tags and trip icons on dark.

### Chart marks
- **Chart Emerald** (chart-in) and **Chart Vermilion** (chart-out): a validated pair for data marks on the dark panel (bars, calendar dots, horizontal bars). Use them only in charts, never for fills or text.

### Neutral
- **Lacquer Ground** (lacquer-ground): page background, and the tab bar at 90% with a blur behind it.
- **Lacquer Well** (lacquer-well): recessed surfaces such as inputs, segmented controls, split panels, menu items and bar tracks.
- **Lacquer Panel** (lacquer-panel): raised panels such as lists, the balance frame, sheets and chart cards.
- **Lacquer Panel Raised** (lacquer-panel-raised): hover and selected states, secondary buttons, pills and avatars.
- **Hairline / Hairline Strong** (hairline, hairline-strong): 1px dividers and control borders.
- **Bone** (bone): primary text. Expense amounts in lists are bone, not red; red is reserved for debt you owe and errors.
- **Bone Muted / Bone Faint** (bone-muted, bone-faint): secondary text, then placeholders and disabled text.

### Named Rules
**The One Jewel Per Role Rule.** Emerald means in, vermilion means out, gold means debts, peacock means trips. A jewel never decorates a different role, and a role never borrows another jewel.

**The Solid Enamel Rule.** Jewel panels are flat solid fills. No gradients, ever.

**The Quiet Expense Rule.** Outgoing amounts in lists are bone with a minus sign. Vermilion ink is kept for "you owe", negative balances and errors, so red still means trouble.

## Typography

**Display Font:** Rozha One (with Georgia, serif)
**Body Font:** Manrope variable 400–800 (with system-ui, Segoe UI, Roboto, sans-serif)

**Character:** A high-contrast sign-painter's serif for figures and page names, against a compact geometric sans that does all the working text. Both fonts are self-hosted.

### Hierarchy
- **Display** (Rozha One 400, clamp(2.6rem, 12vw, 3.4rem), 1.05, lining figures): the balance and trip-wallet figure only. Person-hero (2.5rem) and the amount-entry input (2.6rem) use the same voice.
- **Headline** (Rozha One 400, 1.85rem, 1.1): the page title in the top bar.
- **Title** (Rozha One 400, 1.55rem, 1.15): section titles, sheet headings and jewel-tile figures. Trip card names (1.35rem) and strip figures (1.2rem) step down from this.
- **Body** (Manrope 400, 15px, 1.45, tabular figures): base text. Empty-state copy is capped at 46ch.
- **Body Strong** (Manrope 800, 1.02rem): block headings such as "Recent". Row titles use Manrope 700.
- **Amount** (Manrope 800, 0.98rem, tabular): list amounts, right-aligned.
- **Label** (Manrope 700, 0.8rem, sentence case): field labels, tile labels and figure labels. Tab labels are 0.7rem.

### Named Rules
**The Sign-Painter Numerals Rule.** Rozha One is for headline money figures, page titles and sheet titles. Row amounts, labels and controls are always Manrope.

**The Sentence Case Rule.** Labels are sentence case at weight 700. Nothing in the system is set uppercase or letterspaced.

**The Tabular Column Rule.** All amounts use tabular figures and sit right-aligned in a single column, so digits line up down a list.

## Layout

The layout is a single centred column (max-width 560px) with a 16px side gutter, padded top for the safe area and bottom for the tab bar (64px tabs plus the safe area plus 40px). Blocks are separated by 22px. Tiles and cards sit on a 10px grid gap; inside panels, padding runs 12–22px. Home stacks the balance frame and fringe, then a row of three jewel tiles (In / Out / Owed), the active trip strip, and the recent list. Lists are inset panels of 60px minimum rows on a 36px / flexible / amount grid. Forms are a vertical flex with 14px gaps and two-up field grids. On desktop the column stays 560px and the tab bar pads to match it. Under 360px, two-up grids collapse to one column and the four-way segment becomes two by two.

## Elevation & Depth

Depth comes mostly from tonal layering: well, ground, panel, then panel-raised. Shadows are soft and only drop below painted surfaces. Painted jewel panels add a 1px top highlight like light on lacquer. Sheets lift with a large upward shadow and a thin gold top edge. The tab bar uses a translucent ground with a 14px blur.

### Shadow Vocabulary
- **Frame drop** (`box-shadow: 0 14px 30px -18px rgba(0,0,0,.9)`): under the balance and wallet frames.
- **Jewel lacquer** (`box-shadow: inset 0 1px 0 rgba(255,255,255,.13), 0 8px 18px -12px rgba(0,0,0,.8)`): jewel tiles, the trip strip and active trip cards.
- **Gold frame pinstripe** (`box-shadow: inset 0 0 0 1px rgba(232,185,84,.55), inset 0 0 0 5px <panel>, inset 0 0 0 6px rgba(232,185,84,.22)`): a double gold keyline inside the balance frame. The wallet frame uses .7/.35 alphas.
- **Sheet lift** (`box-shadow: 0 -20px 50px -20px rgba(0,0,0,.9), inset 0 1px 0 rgba(232,185,84,.35)`): bottom sheets.
- **FAB** (`box-shadow: 0 6px 16px -6px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.45)`): the + button.
- **Focus halo** (`box-shadow: 0 0 0 3px rgba(232,185,84,.18)`): focused inputs and the amount field.

### Named Rules
**The Three Ornaments Rule.** The only decoration is (1) the gold jhalar fringe hung under the balance and trip-wallet frames, (2) a 1px bone pinstripe inset 5px inside painted panels (`outline: 1px solid rgba(242,234,219,.2); outline-offset: -5px`, dark at .28 on gold), and (3) the three-colour chamak-patti tape marking the active tab. Do not add a fourth, and do not move these to other surfaces.

**The Ended Goes Plain Rule.** When a trip ends, its paint comes off: the wallet and card drop to the raised neutral panel with a hairline, and the fringe greys out to 35%.

## Shapes

Corners are soft but firm: 20px for hero panels, 14px for tiles, lists and cards, 12px for buttons, inputs and icon buttons, 10–11px for icon wells and calendar cells, and full pills for chips, filters, tags and badges. The balance and wallet frames are a signboard shape: 20px top corners and 6px bottom corners, with the jhalar hanging from the squared edge. Sheets round only their top edge (24px). Borders are 1px hairlines; empty states use a dashed hairline.

## Components

### Buttons
Confident and tactile, pressing to 0.98 scale.
- **Shape:** gently rounded (12px), 46px minimum height, 16px side padding, Manrope 700 0.92rem, optional 18px icon.
- **Primary:** a Truck Gold fill with gold-dark text. Hover lightens to #F0C76A. On a jewel hero (person card), primary becomes a bone fill with ground text.
- **Secondary:** a raised-panel fill with a strong hairline border. Hover brightens the border to muted.
- **Danger:** a transparent fill with a vermilion-ink border at 40% and vermilion-ink text. The first tap arms it into a solid vermilion jewel with bone text.
- **Mini:** a 0.78rem outline button for inline row actions.
- **Icon button:** 42px square at 12px radius. Hover shows the raised panel.

### Chips
- **Choice chip:** a pill 38px high with a strong hairline. When selected it fills Truck Gold with gold-dark text.
- **Filter chip:** a pill with muted text. When pressed it fills bone with ground text.
- **Trip tag / badge:** small pills, peacock-ink on a 12% peacock tint, or a black 25% badge on jewel panels.

### Cards / Containers
- **Balance frame:** a signboard-shaped panel with the gold pinstripe frame and frame drop. The jhalar fringe hangs below it.
- **Jewel tile:** a solid jewel fill at 14px radius with the 1px inner pinstripe and jewel lacquer shadow. Inside: a 0.8rem label with a 16px icon, a Rozha figure with a small Manrope "Rs", and a 0.78rem foot line.
- **List panel:** Lacquer Panel with a hairline border at 14px radius. Rows are divided by hairlines and use a 36px icon well tinted 13–14% in the role's ink.
- **Figures grid:** two columns separated by 1px hairline gaps.

### Inputs / Fields
- **Style:** a Lacquer Well fill with a strong hairline border, 12px radius and 46px height. Labels are 0.8rem 700 in muted above the field.
- **Focus:** the border turns Truck Gold with a 3px gold halo at 18%.
- **Amount field:** a 16px-radius well with a muted "Rs" and the figure in Rozha One at 2.6rem.
- **Segmented control:** a well track with 10px-radius segments. The checked segment is the raised panel, or the role's jewel for Out, In and Group.
- **Switch:** a 44×26 pill that turns Truck Gold when on, with a gold-dark knob.
- **Error:** vermilion-ink text on a 16% vermilion tint.

### Navigation
- **Tab bar:** fixed at the bottom with five tabs and a 72px centre slot for the + button. It uses a translucent lacquer ground with a blur and a top hairline. Tabs show a 22px icon over a 0.7rem 700 label in muted.
- **Active tab:** gold-ink with the chamak-patti tape (30×3px, gold with vermilion and emerald squares) on its top edge.
- **+ button:** a 52px gold disc docked in the tab bar centre that opens the entry sheet. It is not floated over content.

### Bottom Sheet
All forms and menus open as a bottom sheet: Lacquer Panel, 24px top radius, a 40px grab bar and a Rozha title. It slides in over 0.28s on the expo-out curve and leaves over 0.17s. Form actions stick to the bottom on a panel band with a hairline above.

### Debt State Line
A short 2px gold-ink line under a friend's name: solid means open, dashed means partly paid, and a settled friend's name is struck through in muted. A legend restates the three forms.

### Spend Calendar
A seven-column month grid on a panel. Each day's dot is sized by that day's spend. A filled chart-out dot means above the daily average and a hollow ring means below. The selected day gets a 1.5px gold inset ring and today's number turns gold.

## Do's and Don'ts

### Do:
- **Do** give each money role its own jewel: emerald in, vermilion out, gold debts, peacock trips.
- **Do** set headline figures in Rozha One with lining numerals and a small Manrope "Rs" before them.
- **Do** right-align every amount in tabular figures.
- **Do** put Truck Gold text on dark, and gold-dark (#1A1206) text on any gold fill.
- **Do** use the chart-in / chart-out pair for data marks only.
- **Do** open entry and edit flows as bottom sheets with sticky footer actions.
- **Do** carry state in form as well as colour (line style, dot size, strike-through).
- **Do** honour reduced motion; every animation collapses to near zero.

### Don't:
- **Don't** use gradients on jewel panels or the balance card.
- **Don't** add ornament beyond the jhalar fringe, the pinstripe inset and the chamak-patti tab tape, and don't spread the fringe past the balance and wallet frames.
- **Don't** colour ordinary expenses red in lists; vermilion ink means you owe, a negative balance or an error.
- **Don't** use a jewel for a role it doesn't own, or use the jewel fills as text colours on dark (use the -ink tones).
- **Don't** set labels uppercase or letterspaced.
- **Don't** use pastel or light-mode budgeting palettes; the ground is always dark lacquer.

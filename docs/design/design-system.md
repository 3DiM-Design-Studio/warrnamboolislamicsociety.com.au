# WIS design system

How the Warrnambool Islamic Society website looks and behaves. It describes what is built today, so a new designer or developer can keep it consistent. Source of truth for values: `src/app/globals.css` and `src/app/layout.tsx`.

## Direction
Calm, warm and trustworthy. A mosque and community site for people of every age, mostly on phones. Soft off-white pages, near-black text, one fresh green as the single accent, real photographs of the community, and large friendly headings. The green gradient is used for the main action only (Donate, Send, Save), so it stays the first thing the eye finds.

## Colour (tokens in `globals.css`)
| Token | Value | Used for |
|---|---|---|
| `background` | #f4f4f0 | Page background |
| `foreground`, `brand` | #121512 | Text |
| `brand-dark` | #0b0d0b | Dark panels, header text |
| `card` | #ffffff | Cards and form panels |
| `border` / `line-strong` | #e3e4dd / #cfd1c7 | Hairlines / control borders |
| `muted` | #5f655e | Secondary text (5.4:1 on the page background) |
| `accent` | #c9f26b | Highlights and the start of the green gradient |
| `leaf-text` | #0c7a56 | Green text on light backgrounds (4.8:1) |
| `leaf`, `forest`, `forest-deep`, `mint` | #0f8a63, #0f6a4d, #0f4f3a, #dcf1e8 | Success and green surfaces |
| `danger`, `danger-soft`, `danger-dark` | #b3261e, #fbe4e1, #8a1f17 | Errors and destructive actions |
| `sand`, `sand-dark` | #f6edd6, #6b4d0c | Notices and warnings |
| `sunken` | #ecece5 | Quiet panels |

Rules: use a token, not a hex value, in components. Never rely on colour alone (errors also say what is wrong in words). Small green text uses `leaf-text`, not `leaf`. A handful of one-off colours remain inside illustrations, the guide drawings and emails, which cannot use the theme.

## Type
- **Libre Franklin** for all English text, loaded with `next/font` (`display: swap`).
- Four extra script fonts (Tajawal, Noto Nastaliq Urdu, Noto Sans Devanagari, Noto Sans Tamil) are used only for the rotating greeting. They are loaded on demand.
- Page title 24px on phones, 36 to 48px on larger screens. Section titles 24px on phones, 30px from tablet up. Hero title 36px on phones, 72px on desktop. Body text 16px; captions and labels 13 to 14px.
- Line length is kept near 65 characters for reading text.

## Spacing and shape
- 4px and 8px steps (Tailwind's scale). Page content sits in a `max-w-6xl` container with 16px side padding.
- Cards: 16px radius (`rounded-2xl`); hero and big panels 24px (`rounded-3xl`); buttons and chips are fully round.

## Components
Buttons (`btn-primary`, `btn-secondary`), form fields with a visible label above, cards, chips, the section heading with a "see all" link, the photo cards, the thank-you panel, the cookie banner and the footer. Admin has its own set in `src/components/admin/ui.tsx` (Button, Card, Modal, Field, Switch, ConfirmDialog).

## Responsive
- Mobile first: base styles are for phones, then `sm:` (640), `md:` (768), `lg:` (1024).
- Tested at 320, 360, 375, 390, 414, 768, 1024, 1280, 1440 and 1536px, and with a phone held sideways. No horizontal scrolling at any size.
- Touch targets are at least 44px tall on touch screens. On mouse screens some controls are 32 to 40px to keep layouts compact.
- Phones get a slimmer top banner (a moving line), one team card at a time, and a lighter footer.

## Motion
- Purpose only: feedback, orientation and a small amount of delight. Durations 150 to 300ms for controls and up to about 900ms for page-load moments.
- Animate `transform` and `opacity`. Smooth scrolling (Lenis) and the scroll-driven card entrances are switched off by "reduce motion".
- **Tokens** (globals.css): `--dur-fast` 150ms (feedback), `--dur-base` 250ms (menus, larger moves), `--ease` cubic-bezier(0.4, 0, 0.2, 1) (slow in, slow out). Use these for new work. Larger moves never exceed about 500ms.
- **Principles used, and where:**
  - Origin: the mobile menu grows from its button's corner (top right).
  - Follow through: the menu icon turns as the menu opens and closes (`.menu-icon`).
  - Squash: a 0.97 press on buttons (`.btn-primary`, `.btn-secondary`, and `.press` for the Donate pill, quick amounts and gallery filters). Removed under "reduce motion".
  - Stagger: grids of cards rise one after another (`.reveal-cards`), once. `components/reveal-once.tsx` marks a card done when half of it has been seen, so scrolling back does not replay it.
  - Immediate feedback (Doherty): buttons show a pressed state, forms say "Sending..." or "Processing...", the newsletter arrow pulses while sending.
  - Frequency: links, FAQ rows, form fields and navigation get only a quick colour change, with no movement.
  - Interruptibility: the menu closes with Escape, a tap outside, or its button. Dialogs close with Escape. Nothing blocks scrolling.
- **Reduced motion:** one blanket rule near-zeroes every animation and transition. The press squeeze, Lenis, the scroll-driven card entrances and the hero drift are also off.
- **Elevation (three levels):** `--elev-1` cards, `--elev-2` menus and popovers, `--elev-3` dialogs. The Tailwind shadow classes are mapped to these. Do not add shadows to every element.
- **Touch targets:** at least 44px tall for buttons, chips, tabs, header links, the next-prayer strip and icon buttons. Fields wrapped in a label count as 44px because the whole label is tappable.
- **Excluded on purpose:** blurred icon swaps, 3D tilt, dark mode depth (there is no dark mode), multiply blending, masked edges (no sideways-scrolling gallery), confetti or dramatic success effects, and any new animation library. Existing JavaScript effects (Lenis, footer waves, desktop slats) stay as they are and no new continuous ones are added.
- Loading uses grey placeholder shapes and a thin progress line, not spinners, so the page does not jump.
- Heavy visuals (the footer waves, the Stripe card field's background) start only when needed, and not on phones.

## Accessibility (WCAG 2.2 AA)
- One `h1` per page, a skip link, a `lang` attribute, a visible keyboard focus ring, and scroll areas that can be reached with the keyboard.
- Every form box has a visible label. Errors say what to do.
- Pictures have a description, or an empty one when decorative.
- Text contrast is checked with axe on every public page at phone and desktop sizes.

## Images
- Photographs are the community's own. Gallery photos are resized to 1600px and 640px copies on upload and have their location data removed.
- Pictures use `next/image` with set sizes. Admin previews and the membership badge are shown as they are, because they are made in the browser or on the fly.
- Upload rule: only photos the people in them agreed to share. No funerals or other private occasions without written permission.

## Not used on purpose
- No dark mode (the brief did not ask for it).
- No stock photos, no placeholder text, no emoji as icons. Icons come from Lucide, one stroke weight.

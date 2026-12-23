# Brand

What makes the site, the app and the extension look like one product.

| Import                             | Has                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `@better-context/brand/tokens.css` | Colours and fonts as Tailwind tokens. Import after `tailwindcss`       |
| `@better-context/brand/colors`     | The same colours as hex, for canvases and drawings                     |
| `@better-context/brand/logo`       | `<Wordmark>` and `<Mark>`                                              |
| `@better-context/brand/icons`      | `iconLinks`, the browser and home screen icons for a root route's head |
| `assets/`                          | The logo as files, for anywhere outside the code                       |

## Rules

- **One blue.** `brand` is for what can be pressed: buttons, links, focus. Never decoration.
- **The highlighter means "these words".** `marker` goes behind words from a source or a draft, and
  nothing else.
- **Serif is someone else's words.** Quotes only. Everything we say is in the sans.
- **`ok`, `caution` and `danger` are what a check found**, always with words or a different stroke beside
  them, never colour alone.
- **`ink-3` is not for text.** It is 3.6:1 on white. Use `ink-2`.
- **`navy` and `gold` are for illustrations.** `gold` is also the highlighter in clips, where it
  grows to fill the screen when a quote needs context.
- **The logo is drawn, never typed.** `<Wordmark>` is `assets/wordmark.svg`. Don't set the name in a font
  beside the mark: it changes from device to device.
- **The logo is one colour**, taken from the text around it: `ink` on light, white on dark. Use
  `<Mark>` alone only where the name is already beside it or there is no room.
- **No hex in a component.** If a colour is missing, add it here. The exceptions are pictures of other
  things: the window buttons in the demo, the shades matched to a photo.

## Where each app differs

The site has its own large type scale (`apps/web/src/styles.css`). The app uses Kumo's components and
sizes, and `apps/app/src/styles.css` gives Kumo's colours our values. Use Kumo's names there
(`text-kumo-subtle`), so its components and ours match.

The app has a dark mode, and the site doesn't. It uses the `night` colours for text, links and the
highlighter, and Kumo's own dark surfaces.

## Changing something

- **A colour:** change it in `tokens.css` and `colors.ts`. `pnpm --filter @better-context/brand test`
  checks they match and that text stays readable.
- **The logo:** change the outlines in `logo.tsx` and in each SVG in `assets/` (the same test compares them),
  then `pnpm --filter @better-context/brand icons` to draw the PNGs. `icon.png` and `preview.png` were
  exported by hand.

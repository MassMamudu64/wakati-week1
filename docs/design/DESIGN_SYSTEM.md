# Wakati interface system

Wakati Brand Guidelines v2.0 · December 2026 review edition, pp. 4–9. Start with [tokens.css](../../src/app/tokens.css), [globals.css](../../src/app/globals.css) and the scoped workflow styles. This supersedes the pilot's visual specification. The local production app and [synthetic journeys](BEFORE_AFTER.md) serve as the component gallery.

| Role | Implementation |
|---|---|
| Canvas and surfaces | Mist canvas, white cards with the kit border. Deep teal for text and dark areas. Use --muted on mist, --secondary-on-white only on white. |
| Actions | Signature teal and white, secondary outlined teal. Use .button on navigation links and native buttons for mutations. Danger actions have explicit verbs and a confirmation. |
| Focus | 3px teal ring with a 3px light gap. The light edge remains visible against dark surfaces. The skip link targets the main landmark. Retain source order and focus the new step heading on review. |
| State | .success, .warning, [role=alert] and named badges use kit status pairs. Messages explain the change or corrective action. Reserve gold for time or queue context. Announce status changes separately from changing timestamps. |
| Typography | Manrope Variable 700 for display and headings. Inter Variable 400–700 for UI. Display 56/62, h1 40/48, h2 32/40, h3 24/32, regular 16/24, small 14/20, caption 12/16. Responsive maxima use rem, headings scale down on phones. System UI fallback. |
| Layout | --s1 through --s24 represent 4, 8, 12, 16, 24, 32, 48, 64 and 96px. Cards use 20px corners, grouped selections 12px, inputs and actions 8px. Pill for state or compact navigation. 768, 1024 and 1440px media boundaries. Use minmax(0,1fr) for shrinking columns. |
| Controls | 44px minimum hit area, including the clickable label around radios and checkboxes. Pair input types and autocomplete with explicit visible labels. Use fieldset and legend for groups, native validation for simple constraints, role=alert after failed actions and role=status for saves. |
| Motion | --quick 150ms for controls, --ease 220ms for cards. Reduced motion disables transitions and animations. No timed UI advancement. |
| Logo | Brand uses unmodified supplied SVG. Asset canvas includes clear space. Use horizontal at 144–152px in the header. Maintain ≥¼ symbol height around the mark. Minimum widths 120px horizontal, 80px stacked and 24px symbol. Only the supplied favicon can go to 16px. |

Use [contrast.mjs](../../tests/contrast.mjs) for foreground/background pairs and Playwright for rendered controls. Test long content, zoom, keyboard, forced colors and reduced motion when changing a pattern. Never add a status from a design example without a matching data contract.

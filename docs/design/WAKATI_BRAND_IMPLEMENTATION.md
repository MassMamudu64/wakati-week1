# Wakati v2 implementation record

Source reviewed in full · Wakati_Brand_Guidelines_v2.pdf, 16 pages, version 2.0, December 2026, design review edition. Companion Wakati_Brand_Kit_v2.zip supplies masters, fonts guidance, communication examples and simulated screens. The application data contracts decide which interactions are available.

| PDF | Application decision |
|---|---|
| 1–3, 6 | One Wakati brand. Use the period in artwork. Outcome-led search and plain feedback, with “Your time. Your business.” for owners. No payment promise, staff, insights or standalone products. |
| 4–5 | [Brand assets](../../public/brand) copied from Wakati_Brand_System_v2/logos without path edits, recoloring, cropping or effects. Light and reversed primary SVGs, stacked and symbol light masters, favicon and touch icon. |
| 7–9 | [Design system](DESIGN_SYSTEM.md) maps the seven colors, additional semantic status pairs from kit tokens.json, accessible controls, scale and responsive rhythm. |
| 10 | Dark calendar and clock panel, business/service search, live directory, benefits, booking help and owner CTA. No fictional directory entries. |
| 11 | Local availability and booking review use the same business zone. Guest receipt access and signed-in management stay distinct. No price data is published. |
| 12 | Only appointment check-in admits customers. Position, estimated workload and refresh time have distinct labels. |
| 13 | Operational overview and tenant-filtered tasks. No sample metrics or charts. |
| 14 | Print and social proofs are outside application scope. |
| 15 | Local transactional rendering and Mailpit only. No new messaging triggers. |
| 16 | Local review branch. No production rollout or trademark claim. |

## Asset and release decisions

Fontsource variable Inter and Manrope 5.3.2 are installed from the lockfile. Their package LICENSE files identify SIL OFL 1.1. CSS and required subsets are served locally, with no runtime font host. No font binaries in Git. Attribution and license files are distributed in public/brand/licenses.

The kit describes the vector mark as a proposed interpretation. Brand owner approval is still needed for the mark, small-size legibility, naming, copy and tokens. Obtain trademark and distinctiveness review before release. Product review must validate publication language, estimated-wait comprehension and owner tasks with real operators. The [Minnesota research](../market/MINNESOTA_MARKET_RESEARCH.md) motivates phone-first independent service workflows without establishing demand. Preserve the independent [release hold](../progress/RELEASE_READINESS.md).

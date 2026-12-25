# Accessibility review · Wakati v2.0

Target WCAG 2.2 AA and the stricter 44px brand hit area from pp. 7–9, 11–13 and 15. Tested December 23, 2026 on Windows using production-mode local Next, Playwright and Edge. These are sampled implementation checks. Accessibility certification and human speech verification remain open.

| Check | Result and boundaries |
|---|---|
| Reflow | 375, 768, 1024 and 1440 CSS px. The browser captures check the document does not overflow horizontally. Review also passed at 320 and 1280. The phone booking summary is inline and linked to avoid covering controls. |
| Targets and focus | [layout.mjs](../../tests/layout.mjs) checks bounding boxes of rendered anchors, buttons, summaries, inputs, textareas, selects and the clickable labels for radios/checkboxes when capturing. The first Tab exposes a 3px skip ring, Enter focuses main. Menu opens by keyboard, Escape restores focus. Review focuses its heading, Tab goes to Edit, Edit restores the selected time and contact values. |
| Semantics | Accessible names, landmarks, current page/step, field groups, labels, native validity, alert and status feedback. Browser accessibility-tree samples cover queue position and fallback headings. Visible text accompanies state colors. Nonessential artwork is hidden from assistive technology. |
| Live updates | Visit heading changes are polite. Position and estimate are separate from the timestamp. Tested offline warning, reconnection, delayed-read warning, fresh-read recovery, serving and completion. A socket join alone cannot mark a ticket fresh. Check announcement frequency and pronunciation of offsets manually. |
| Automated scan | [browser.mjs](../../tests/browser.mjs) found no serious or critical axe issues in the final sampled owner signup, onboarding, saved hours, directory, slot details, review, confirmation, owner appointments, customer signup, results and My visits. Other impact levels and every interactive state are outside that assertion. |
| Motion and fonts | Edge loaded both local variable families. With reduced motion, computed Search transition duration was zero. |
| Email | [messages.mjs](../../tests/messages.mjs) checked both rendered examples for four-width overflow and 44px link height. Mailpit acceptance is local evidence only. |

## Calculated contrast

Run node tests/contrast.mjs against the actual token file. All 17 specified role pairs passed. Ratios are rounded after testing. Body copy thresholds are 4.5 to 1, control edges and focus 3 to 1.

| Pair | Ratio |
|---|---:|
| Deep teal on mist | 10.90 |
| Muted on mist | 6.08 |
| Slate on white | 4.76 |
| White on signature teal | 6.69 |
| Mint on deep teal | 9.15 |
| Deep teal on time gold | 9.35 |
| Success, warning, danger on their own backgrounds | 5.75, 6.12, 5.76 |
| Teal focus on mist and white | 6.26, 6.69 |
| Control edge on mist | 4.45 |

## Remaining verification

Use real NVDA/Edge, VoiceOver/Safari and TalkBack/Chrome. Confirm that step changes, disabled times, inline failures, delayed data and final states are announced once and in order. Check 200% browser zoom, larger system text, forced colors, physical touch input and keyboard-only completion of all disclosure actions. Test low bandwidth, interrupted server actions, multiple people waiting, translated content and email clients that strip CSS. Prior pilot performance samples are historical. No new field-performance claim.

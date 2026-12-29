# Soft SaaS preset (opt-in)

Use this reference **only when the user asks for it** (for example: "soft SaaS", "Linear-like", "Untitled UI style", "elevated SaaS dashboard", or "keep it crisp with subtle semantic accents"). Do not apply it by default, because the main `unslop` workflow avoids forcing one look on every product.

Keep the product, its features, its content and the order of sections unchanged. Everything that makes a screen look generated stays banned: hue gradients, gradient text, glows, emoji icons, invented claims or proof, and looping motion.

## Where these rules override the defaults

These overrides replace the matching defaults in `SKILL.md`, `references/tokens.md` and the final checklist whenever this preset is active:

| Topic | Default unslop | Soft SaaS preset |
| --- | --- | --- |
| Metric figures | 28 to 32, weight 500 | 32 to 40, weight 700 (or 800 on a single hero KPI), tracking -0.02em, tabular figures |
| Section titles | 400 to 500, 600 rarely | 18 to 20, weight 600 |
| Stat cards | Numbers only, no icons | One quiet 16px line icon next to the label or top corner is allowed |
| Navigation rows | 32 to 36 tall | 40 to 44 tall (48 max for touch-first apps) |
| Active navigation item | Small surface step + hairline | Soft tinted surface (8 to 10% accent) + accent text color, radius 10 to 12 |
| Sidebar group labels | Sentence case | 11 to 12px muted text; uppercase with subtle tracking (0.04em) is allowed |
| Card radius | 12 to 16 | 16 to 20 (modals and large feature panels 24) |
| Page padding | 24 to 32 | 32 to 40 beside the sidebar on desktop |
| Semantic chrome color | One accent | Up to four consistent semantic roles: blue for primary actions, amber for warnings/highlights, green for success, purple or rose only for distinct special states (never decorative gradients) |

## Shared baseline with default unslop

- 4px spacing scale: card padding 20 or 24, card gaps 16 or 20, section gaps 24 to 32
- Sidebar 240 to 260 wide, icons 16 to 18px (stroke 1.5) from one set
- Neutral surfaces: `#FAFAFA` or `#F8F9FA` page background, `#FFFFFF` cards (light mode), `#0F0F10` / `#141415` / `#19191B` (dark mode)
- Text contrast: `#111827` or `#0F172A` primary, `#525252` or `#6B7280` secondary; every text/background pair reaches at least 4.5 to 1
- Body and labels 13 to 14px, secondary meta 12 to 13px
- Status tint rules follow [tokens.md](tokens.md) (no border, no glow)
- One accent meaning per color across the entire screen; never reassign green/amber/blue arbitrarily

## Checklist adjustments for Soft SaaS

When verifying a Soft SaaS run against the checklist in `SKILL.md`:
- Allow semantic multi-accent mapping (one fixed meaning per hue) instead of strictly one accent
- Allow weights up to 700 (800 max for one primary KPI figure) and uppercase tracked sidebar group labels
- Allow one quiet icon inside stat cards
- Still fail on: hue gradients, gradient text, glows, colored shadows, emoji icons, inconsistent spacing, low contrast (<4.5:1), fake claims, and looping motion

---

Part of unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.

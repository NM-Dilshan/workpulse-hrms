# WorkPulse design system

The W pulse mark, fine time ticks and connected intervals express the rhythm of a working day. Use primary.svg on light surfaces, dark-background.svg on forest and compact.svg at small sizes. The preview dial is illustrative.

## Tokens

Edit src/app/globals.css in frontend. Tailwind and shadcn share these variables.

| Purpose                        | Colors                             |
| ------------------------------ | ---------------------------------- |
| Forest, hover, deep            | #12372A, #1B4938, #0A261C          |
| Lime, hover, soft              | #D5F572, #C4E960, #EFF8D7          |
| Canvas, card, secondary        | #F7F8F4, #FFFFFF, #F0F3ED          |
| Ink, secondary, muted          | #17211B, #65736A, #758078          |
| Border, input                  | #E3E8E0, #CCD6CC                   |
| Success, warning, danger, info | #15803D, #D97706, #DC4545, #2563EB |

Use status -ink text on matching -soft fills. Use muted-foreground for small supporting copy. Reserve low contrast muted colors for decoration. Always use dark ink on lime.

## Composition

Use Manrope for the wordmark and headings, Inter for body and controls. Reserve display type for the preview. Page titles scale from 28 to 40px, sections use 24px, cards 18px, body 16px, labels 14px and captions 12px. Use tabular figures for time and statistics.

Space elements in multiples of 4px. Radii sm, md, lg, xl and pill are 8, 12, 16, 24 and 9999px. Prefer medium controls, large panels, quiet borders and little shadow. Stack content first and switch to a 55/45 split at 1024px. Check 360 through 1920px and allow wrapping.

## Interaction

Use forest for primary, accent for lime actions, outline for alternatives, ghost for low emphasis and destructive for irreversible actions. Disable busy actions and keep their text visible. Pair every field with a Label using htmlFor and id. Link errors via aria-describedby and aria-invalid. Use leadingIcon and togglePassword when useful. Use Lucide at 16–20px with consistent 2px strokes. Give icon-only actions accessible names and aim for 44px touch areas.

Keep keyboard focus visible. Announce status politely and pair color with text. Aim for WCAG AA contrast. Use 150–250ms transitions and honor reduced motion. Avoid heavy shadows, glass panels, marketing gradients, repetitive cards, fabricated metrics and decorative controls.

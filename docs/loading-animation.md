# Flask loading indicator

Initial page loading, the shared data-loading indicator and the temporary pending-work favicon use the same SVG flask. Liquid waves, rising bubbles and vapor animate during real pending work; there is no artificial delay or progress percentage. Reference counting, cancellation and completion behavior remain unchanged.

The SVG and animation CSS are inlined into `index.html` by Vite, so the first loading frame does not depend on React, the application bundle or another asset request. The React indicator uses a unique SVG clip/gradient ID. English startup text and existing localized data-loading labels are retained. Decorative SVG is hidden from assistive technology; existing status/progress semantics remain.

`prefers-reduced-motion` stops the waves and bubbles and keeps a visible still flask. The compact data indicator supports all three systems' dark themes and returns the tab to its normal favicon after the final request settles.

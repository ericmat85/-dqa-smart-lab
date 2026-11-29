# Flask loading indicator

Initial page loading and the shared data-loading indicator use the same SVG flask. The two bubbles above its neck are enlarged for visibility. Liquid waves, rising bubbles and vapor animate during real pending work; there is no artificial delay or progress percentage. Reference counting, cancellation and completion behavior remain unchanged.

The SVG and animation CSS are inlined into `index.html` by Vite, so the first loading frame does not depend on React, the application bundle or another asset request. The React indicator uses a unique SVG clip/gradient ID. English startup text and existing localized data-loading labels are retained. Decorative SVG is hidden from assistive technology; existing status/progress semantics remain.

`prefers-reduced-motion` stops the waves and bubbles and keeps a visible still flask. The compact data indicator supports all three systems' dark themes and returns the tab to its normal favicon after the final request settles.

The browser tab uses a circular molecular-node symbol rather than the flask. During real pending work, a cyan arc orbits the stationary symbol; reduced motion keeps the arc still. `brandFavicon.mjs` supplies both the static asset and loading frames, and the versioned icon URL replaces the earlier cached flask.

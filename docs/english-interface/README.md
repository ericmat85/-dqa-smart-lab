# English public experience

Production builds set `VITE_DEFAULT_UI_LANGUAGE=en`. The same preference applies to the requester portal, laboratory portal, laboratory management, public sign-in/recovery screens, previews, administration and E1–E4. Other builds retain Chinese unless they explicitly set this flag.

The `public-english-v1` browser preference policy migrates legacy language defaults once, while retaining font size and page size. Subsequent explicit language changes in Interface settings remain available. Sign-in does not overwrite an explicit language choice. The initial HTML language and loading state also follow the build setting.

`uiEnglishDictionary.mjs` merges the base UI dictionary with the reviewed static additions in `i18n.en.mjs`. Dynamic templates preserve argument positions; unknown names and user-authored content remain intact. JSX localization translates visible native text, accessible labels, titles and placeholders. Fragment text is included. Source label attributes let the isolated guided workflow identify its existing actions in either language.

Localization does not change stored records, identifiers, input values, enum values, signature state, authorization or uploaded document contents. English search indexes the displayed English terminology alongside the original catalog terms. AI request language follows the active interface preference; generated task prompts and standard export headings follow it as well. No visitor translation API or additional provider call is used for interface rendering.

Validation:

```sh
node --test tests/english-ui.test.mjs tests/browser-modes.test.mjs
BROWSER_MODE=business-en PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npx playwright test e2e/english-system.spec.mjs
BROWSER_MODE=business PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npx playwright test e2e/login-recovery.spec.mjs
VITE_ORIGINAL_BUSINESS=true VITE_BUSINESS_AI=true VITE_DEFAULT_UI_LANGUAGE=en VITE_PRIVATE_PREVIEW=0 VITE_SANDBOX_API_BASE='' npm run build
```

The English suite audits all three portals, every administration tab, sign-in and recovery, English search, native sample-ID validation, AI request language and isolated guide initialization on desktop and mobile. Browser modes explicitly set their own language so the existing Chinese suites remain deterministic.

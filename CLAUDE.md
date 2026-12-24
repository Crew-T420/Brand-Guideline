# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The Crew-T Brand Guideline site: a static Astro site in English and Thai, served by Cloudflare Workers at designs.crew-t.com. README.md covers what's on it and where words, drawings and styles are changed.

## Commands

```bash
npm run dev        # http://localhost:4321
npm run build      # into dist/
npm run preview    # serves dist/
npm test           # tests dist/, so build first; needs Google Chrome, or CHROME=/path/to/one
node --test tests/files.test.js                                 # one file, no browser
node --test --test-name-pattern="globe" tests/browser.test.js   # one test
```

There is no linter. The tests use Node's own runner and drive Chrome directly (`tests/chrome.js`), without Playwright or Puppeteer.

## The owner's rules

- Ask before every deploy, and before creating a remote or pushing. Commit only when asked.
- Commits have one author and committer, `kknøwnn. <57518024+kknownn@users.noreply.github.com>`, with no `Co-Authored-By` and no "Generated with" line.
- Ask before adding a package. Only `astro`, `wrangler` and `lucide-static` (icons) are agreed. Versions are exact.
- Everything is served from our own address: no outside fonts, scripts or trackers.
- No readable words in components or scripts. They live in `src/content/<en|th>/<chapter>.json`, and both languages must have the same keys and list lengths (tested).
- Don't change the cobalt color, `#0762c8`.
- When something is undecided, ask one short question with options A, B, C, and say which you'd pick and why.
- The voice is short, exact and a bit dry. Thai is set in Anuphan with no italics and no letter spacing. Crew-T, OK, CHECK, DANGER, OFFLINE, stays critical*, token names and code stay in English.

## How a page is made

`src/site.js` is the map: chapter order, icons, opener moves, links and labels. `src/structure.json` lists each chapter's sections and whether each has a try-it box, downloads or component code. `src/pages/[...path].astro` makes every page in both languages. Tools, Resources, License and Home have their own components; the rest go through `Chapter.astro` and `Section.astro`.

A section `logo-4` is put together from:

- its words in `content/<lang>/logo.json`
- `src/fragments/logo-4.show.html`, the drawing, and `logo-4.try.html`, the thing to try
- for try-it boxes, `src/scripts/try/<data-demo>.js`, loaded only on pages that have one. Its replies come from the word file.

`src/lib/fragment.js` fills `{{slot}}` in the drawings and stops the build if a word is missing. `compressHTML` is off because spaces between tags are part of the drawings and of the code people copy.

`src/components/parts/` is the HTML people copy, printed as code by `Source.astro`. `src/downloads/` is what goes in the zips. Colors are repeated in four files and component styles in two (see README); change them together.

`src/middleware.js` marks English-only text on Thai pages with `lang="en"` and number-only text with `data-figures`. `styles/thai.css` relies on that to pick fonts.

## How it behaves in the browser

- **Changing chapter doesn't reload.** `scripts/chapters.js` fetches the next page, replaces `.view`, and morphs `.side`, `.ct-appbar` and `.chapters` in place. The morph removes attributes the next page's HTML doesn't have, so anything a script adds there must be set again. Code that prepares page content has to run both at first load and in the `start(...)` callback in `scripts/main.js`.
- **One clock.** Motion runs at 12 ticks a second (`TICK` in `scripts/motion.js`). With reduced motion nothing moves; check `still.matches`.
- **The film** (`scripts/film.js`) covers the page on arrival and refresh, until fonts and pictures are ready. The inline scripts in `Page.astro` put it up before the first paint.
- **Reader mode** is supported. Pictures and controls carry `entry-unrelated` so browsers leave them out, and values that copy are `[role="button"][data-copy]` text because reader modes drop `<button>`.

## Screens

Under 900px there is no header or side menu, only the tab bar: Home, Chapters, language. From 900 to 1180px the side menu is icons only. `styles/edges.css` holds everything about islands, nearly square screens and the folded iPhone Duo:

- **Nearly square** screens get an upright bar on the right. The media query is repeated in `scripts/bar.js`.
- **Folded iPhone Duo** (`html.strip`, set in `Page.astro`): Safari gives the page 382 of the screen's 466 points and keeps a strip on the right for the clock and its own buttons.
  - **Drawing:** anything fixed or sticky is cut off at the strip, but ordinary content wider than the page shows there. So color is made wider than the page, and `bar.js` undoes any sideways scroll that allows.
  - **Holding still:** the bar is `position: absolute`, held in place by a `ScrollTimeline` animation in `bar.js`. Don't make that a CSS scroll animation: it jumped while scrolling, and the build merges it into a shorthand Safari ignores.
  - **Taps:** Safari sends a tap in the strip to `<html>`, with the right coordinates but not the link drawn there. The click listener in `bar.js` finds the link by its position, for the bar and `a.next` only. Anything else that should work in the strip has to be added there.

Chrome doesn't copy these Safari habits. The Duo test sets the sizes and sends its taps to `<html>` itself, and it isn't a `phone` page because Chrome's phone mode zooms out to fit the wide color, which turns `strip` off. So a change here also has to be checked in the iPhone Duo simulator. `simctl` can't tap; an XCUITest that taps coordinates in Safari (`com.apple.mobilesafari`) can.

## GitHub

`check` builds and tests pull requests and `main`. `deploy` runs only by hand, from `main`.

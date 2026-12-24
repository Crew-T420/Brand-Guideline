![Crew-T Brand Guideline](github/readme-banner.png)

How Crew-T looks, sounds and moves. The site is [designs.crew-t.com](https://designs.crew-t.com), built with **Astro** and served as plain files by **Cloudflare Workers**.

Nine chapters, three appendices, two languages. If something here disagrees with the site, the site is right.

---

## What's in it

| | |
| --- | --- |
| **1 to 9** | Story, Logo, Color, Type, Layout, Graphic elements, Motion, Components, Applications |
| **A** | Tools: make a lockup, a title card or a number card, then save it |
| **B** | Resources: logo, colors, fonts, icons, patterns, films, components |
| **©** | License: who made what, and what you can do with it |

## How it behaves

- **English and Thai.** The first visit follows the device. After that, your choice is kept.
- **12 ticks a second.** Every move on the site runs on one clock. If the device asks for less motion, nothing moves.
- **Components that work.** Hover them, type in them, copy their HTML.
- **Phones get their own layout.** Drawings are laid out again, not shrunk.
- **The tab bar moves to the side when height is short.** On nearly square screens, like an unfolded phone, it stands on the right. On a folded iPhone Duo it stands in the strip beside the page, between Safari's own buttons.
- **Readable.** Works with a keyboard. Text contrast is at least 4.5 to 1, except where we show you a bad example.
- **Nothing from elsewhere.** Fonts, icons, pictures and films all come from our own address. No trackers.

## Run it

You need Node 22.23.4 or newer.

```bash
npm install
npm run dev
```

It opens at http://localhost:4321. To build into `dist/` and look at the result:

```bash
npm run build
npm run preview
```

## Test it

```bash
npm run build
npm test
```

It needs Google Chrome and no other package. It opens every page on a desktop and a phone, stands the bar on nine shapes of screen, presses the things people press, and checks links, colors, downloads and that both languages say as much.

It can't see how Safari draws on an iPhone, or where Safari sends a tap. After changing the tab bar or `src/styles/edges.css`, open the site on an iPhone Duo or in Xcode's simulator, scroll, and tap all three buttons.

On GitHub, `check` does the same for every pull request and every change to `main`. `deploy` puts the site online, and only when someone presses **Run workflow**. It needs two secrets in an environment called `production`: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Change it

**Words** are in `src/content/en` and `src/content/th`, one file per chapter. Change both. No words live in the code.

**Drawings** are in `src/fragments`, as HTML. A `{{name}}` in a drawing is filled from the chapter's word file. If the word is missing, the build stops and says which one.

**Colors and sizes** are in `src/styles/tokens.css`. People also download them, so make the same change in:

- `src/downloads/tokens.css`
- `public/files/tokens.css`
- `public/files/tokens.json`

**Component styles** are in `src/styles/parts.css`. The copy people download is `src/downloads/bundle.css`.

**A new chapter** starts in `src/site.js`, which holds the order, the icons and the sections.

## Where things are

```
.
├── src/
│   ├── site.js            # chapters, order, icons, links
│   ├── structure.json     # the sections in each chapter
│   ├── content/           # every word, in en/ and th/
│   ├── fragments/         # the drawings and the things to try
│   ├── components/        # page pieces, and the design system in parts/
│   ├── layouts/           # the frame every page shares
│   ├── pages/             # addresses, and the zip downloads
│   ├── scripts/           # motion, menus, working components, tools
│   ├── styles/            # tokens, components, page, phone, Thai
│   ├── letters/           # letter outlines for the Tools page
│   └── downloads/         # styles that go in the components zip
├── public/
│   ├── files/             # everything people can download
│   ├── fonts/
│   ├── img/
│   └── share/             # link previews; Home has one, the rest one per language
├── tests/                 # what npm test runs
├── .github/workflows/     # check and deploy
├── tools/letters.py       # makes src/letters again, if a font changes
└── wrangler.jsonc         # Cloudflare address and settings
```

## Made by others

| What | Who | License |
| --- | --- | --- |
| NK57 Monospace | Raymond Larabie, Typodermic | CC0 1.0 |
| IBM Plex Sans, IBM Plex Mono | IBM | SIL OFL 1.1 |
| Anuphan | Cadson Demak | SIL OFL 1.1 |
| [Lucide](https://lucide.dev) icons | Lucide contributors, partly from Feather | ISC, MIT |

The full texts are in [`public/files/LICENSES.md`](public/files/LICENSES.md).

## License

© 2027 Crew-T. All rights reserved.

That covers the name, the mark, the patterns, the films, the Design Book, the words and drawings, and the code of this site. Use the files as they are to make things for Crew-T. For anything else, ask the crew first. The terms are in [`LICENSE`](LICENSE).

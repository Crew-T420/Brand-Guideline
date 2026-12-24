import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://designs.crew-t.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'file' },
  // Spaces between tags are part of the drawings and of the code people copy.
  compressHTML: false,
  devToolbar: { enabled: false },
  i18n: { locales: ['en', 'th'], defaultLocale: 'en', routing: { prefixDefaultLocale: false } },
});

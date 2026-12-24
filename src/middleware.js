// On Thai pages, marks text that's only in English with lang="en", and text that's only numbers with data-figures.
// Both keep the English fonts and spacing, and screen readers say the English in English.
const LEAF = /<(?!title|script|style|option|textarea|html|body)([a-z][a-z0-9]*)((?:\s[^<>]*)?)>([^<>]*[A-Za-z0-9][^<>]*)(?=<\/\1>|<br)/g;

export async function onRequest({ currentLocale }, next) {
  const page = await next();
  if (currentLocale !== 'th' || !page.headers.get('content-type')?.includes('text/html')) return page;
  const html = (await page.text()).replace(LEAF, (all, tag, attrs, words) => {
    if (/[\u0E00-\u0E7F]/.test(words) || /\slang=/.test(attrs)) return all;
    return `<${tag}${attrs} ${/[A-Za-z]/.test(words) ? 'lang="en"' : 'data-figures'}>${words}`;
  });
  return new Response(html, page);
}

import { en } from './i18n/en';

/**
 * FAQ used for the FAQPage JSON-LD. Derived from the English dictionary so the
 * structured data always matches the visible (server-rendered, English) FAQ
 * section exactly - Google requires FAQ markup to mirror on-page content.
 */
export const FAQ: { q: string; a: string }[] = [
  { q: en.faqQ1, a: en.faqA1 },
  { q: en.faqQ2, a: en.faqA2 },
  { q: en.faqQ3, a: en.faqA3 },
  { q: en.faqQ4, a: en.faqA4 },
  { q: en.faqQ5, a: en.faqA5 },
  { q: en.faqQ6, a: en.faqA6 },
  { q: en.faqQ7, a: en.faqA7 },
  { q: en.faqQ8, a: en.faqA8 },
];

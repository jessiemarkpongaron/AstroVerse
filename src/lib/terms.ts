import { DAILY_GENERATION_LIMIT } from '../../supabase/functions/_shared/reading.ts';
import terms from '../content/terms.json';
import { AI_READING_PRICE_PESOS } from './payments.ts';
import type { PageMeta } from './signPages.ts';

/** Terms of use (src/content/terms.json). Shown only once review is "approved". */
export const TERMS = terms;
export const TERMS_PATH = '/terms';

export const termsPublished = (): boolean => TERMS.review === 'approved';

/** Fills {price} and {dailyLimit} from the code, so the page always matches what's enforced. */
export const fillTerms = (text: string): string =>
  text
    .replaceAll('{price}', String(AI_READING_PRICE_PESOS))
    .replaceAll('{dailyLimit}', String(DAILY_GENERATION_LIMIT));

export const TERMS_META: PageMeta = {
  title: 'Terms of Use | AstroVerse',
  description:
    'How AstroVerse works: readings are for entertainment and reflection, how paid AI readings and refunds work, and fair use.',
  path: TERMS_PATH,
};

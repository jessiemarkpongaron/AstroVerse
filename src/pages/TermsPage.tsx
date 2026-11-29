import { PolicyDocument } from '../components/Policy/PolicyDocument.tsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { TERMS, TERMS_META, fillTerms, termsPublished } from '../lib/terms.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

/** Hidden (not found) until the text is approved; tests pass includeDraft. */
export function TermsPage({ includeDraft = false }: { includeDraft?: boolean }) {
  useDocumentMeta(TERMS_META);
  if (!includeDraft && !termsPublished()) return <NotFoundPage />;
  return (
    <PolicyDocument
      title="Terms of Use"
      updated={TERMS.updated}
      intro={fillTerms(TERMS.intro)}
      sections={TERMS.sections.map((s) => ({
        heading: s.heading,
        items: s.items.map(fillTerms),
      }))}
    />
  );
}

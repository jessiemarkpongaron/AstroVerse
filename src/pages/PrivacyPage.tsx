import { PolicyDocument } from '../components/Policy/PolicyDocument.tsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { aiReadingsEnabled } from '../lib/features.ts';
import { PRIVACY as privacy, PRIVACY_META, privacyPublished } from '../lib/privacy.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

/** Hidden (not found) until the text is approved; tests pass includeDraft. */
export function PrivacyPage({ includeDraft = false }: { includeDraft?: boolean }) {
  useDocumentMeta(PRIVACY_META);
  if (!includeDraft && !privacyPublished()) return <NotFoundPage />;
  const ai = aiReadingsEnabled();
  return (
    <PolicyDocument
      title="Privacy"
      updated={privacy.updated}
      intro={privacy.intro}
      sections={privacy.sections.map((s) => ({
        heading: s.heading,
        items: [...s.items, ...(ai && 'aiItems' in s ? s.aiItems : [])],
      }))}
    />
  );
}

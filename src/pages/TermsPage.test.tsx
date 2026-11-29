// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { DAILY_GENERATION_LIMIT } from '../../supabase/functions/_shared/reading.ts';
import { AI_READING_PRICE_PESOS } from '../lib/payments.ts';
import { TERMS, termsPublished } from '../lib/terms.ts';
import { TermsPage } from './TermsPage.tsx';

const page = (includeDraft: boolean) => (
  <MemoryRouter>
    <TermsPage includeDraft={includeDraft} />
  </MemoryRouter>
);

describe('TermsPage', () => {
  it('renders every section with the date', () => {
    render(page(true));
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeInTheDocument();
    for (const s of TERMS.sections) {
      expect(screen.getByRole('heading', { level: 2, name: s.heading })).toBeInTheDocument();
    }
    expect(screen.getByText('Last updated November 30, 2026')).toBeInTheDocument();
  });

  it('fills the price and daily limit from the code that enforces them', () => {
    const { container } = render(page(true));
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/[{}]/);
    expect(text).toContain(`Unlocking a saved chart costs ₱${AI_READING_PRICE_PESOS}`);
    expect(text).toContain(`up to ${DAILY_GENERATION_LIMIT} new AI readings a day`);
  });

  it('keeps readings as entertainment and makes no promises about outcomes', () => {
    const text = JSON.stringify(TERMS).toLowerCase();
    expect(text).toContain('not medical, legal, financial, career or psychological advice');
    for (const banned of ['guarantee', 'accurate predictions', '100%', 'destined']) {
      expect(text).not.toContain(banned);
    }
  });

  it('stays hidden until the text is approved', () => {
    render(page(false));
    const heading = termsPublished() ? 'Terms of Use' : 'Page not found';
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });
});

import { Link } from 'react-router';
import { AdminOnly } from '../components/Admin/AdminOnly.tsx';
import { ACCESS, JOURNEY, SECTIONS, type GuideLink } from '../content/howItWorks.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';

const META = {
  title: 'How the site works · AstroVerse admin',
  description: 'Team guide to every AstroVerse page and link.',
  path: '/how-it-works',
};
const quiet = 'text-slate-600 dark:text-slate-400';
const pathChip =
  'rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs break-all text-slate-700 dark:bg-dusk dark:text-slate-300';

function LinkRow({ link }: { link: GuideLink }) {
  return (
    <li className="space-y-1 border-t border-slate-200 py-2 first:border-t-0 dark:border-dusk">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-medium">{link.name}</span>
        {link.path && <code className={pathChip}>{link.path}</code>}
        {link.who && <span className={`text-xs ${quiet}`}>{link.who}</span>}
      </p>
      <p className={`text-sm ${quiet}`}>{link.what}</p>
    </li>
  );
}

/** Team guide to the site's navigation (admins only; holds no private data). */
export function HowItWorksPage() {
  useDocumentMeta(META);
  return (
    <AdminOnly>
      <div className="space-y-8">
        <header className="space-y-1">
          <Link to="/admin" className="text-sm text-gold-dark underline dark:text-gold">
            ← Admin
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">How the site works</h1>
          <p className={`text-sm ${quiet}`}>
            Every page and link, where it goes and what it does. Every reading works from one birth
            chart; ₱99 unlocks the rest of a saved chart.
          </p>
        </header>

        <section aria-labelledby="hiw-journey" className="space-y-3">
          <h2 id="hiw-journey" className="text-lg font-semibold">
            The visitor journey
          </h2>
          <ol className="space-y-2">
            {JOURNEY.map((step, i) => (
              <li
                key={step.name}
                className={`rounded-xl border p-3 ${
                  i === JOURNEY.length - 1
                    ? 'border-gold bg-gold/10'
                    : 'border-slate-200 dark:border-dusk'
                }`}
              >
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-xs font-semibold text-gold-dark tabular-nums dark:text-gold">
                    {i + 1}
                  </span>
                  <span className="font-semibold">{step.name}</span>
                  <code className={pathChip}>{step.path}</code>
                </p>
                <p className={`text-sm ${quiet}`}>{step.what}</p>
              </li>
            ))}
          </ol>
          <p className={`text-sm ${quiet}`}>
            Signed-in visitors can also start from My charts (/charts) and open a saved chart.
          </p>
        </section>

        {SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={`hiw-${section.id}`} className="space-y-3">
            <h2 id={`hiw-${section.id}`} className="text-lg font-semibold">
              {section.title}
            </h2>
            <p className={`text-sm ${quiet}`}>{section.intro}</p>
            {section.groups.map((group) => (
              <div
                key={group.heading}
                className="space-y-1 rounded-xl border border-slate-200 p-3 dark:border-dusk"
              >
                <h3 className="font-semibold">{group.heading}</h3>
                {group.intro && <p className={`text-sm ${quiet}`}>{group.intro}</p>}
                {group.links.length > 0 && (
                  <ul>
                    {group.links.map((link) => (
                      <LinkRow key={link.name} link={link} />
                    ))}
                  </ul>
                )}
                {group.notes?.map((note) => (
                  <p key={note} className={`text-xs ${quiet}`}>
                    {note}
                  </p>
                ))}
              </div>
            ))}
          </section>
        ))}

        <section aria-labelledby="hiw-access" className="space-y-3">
          <h2 id="hiw-access" className="text-lg font-semibold">
            Free vs ₱99
          </h2>
          <ul className="space-y-2">
            {ACCESS.map((row) => (
              <li
                key={row.feature}
                className="rounded-xl border border-slate-200 p-3 text-sm dark:border-dusk"
              >
                <p className="font-medium">{row.feature}</p>
                <dl className="mt-1 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className={quiet}>Signed out</dt>
                    <dd>{row.signedOut}</dd>
                  </div>
                  <div>
                    <dt className={quiet}>Signed in</dt>
                    <dd>{row.signedIn}</dd>
                  </div>
                  <div>
                    <dt className={quiet}>Unlocked (₱99)</dt>
                    <dd>{row.unlocked}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
          <p className={`text-sm ${quiet}`}>
            One payment unlocks one saved chart. Admins can open everything without paying.
          </p>
        </section>
      </div>
    </AdminOnly>
  );
}

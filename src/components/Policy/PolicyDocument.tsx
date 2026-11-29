import { DateTime } from 'luxon';
import { Link } from 'react-router';

export interface PolicySection {
  heading: string;
  items: string[];
}

/** Shared layout for the Privacy and Terms pages: title, date, intro, bulleted sections. */
export function PolicyDocument(props: {
  title: string;
  updated: string;
  intro: string;
  sections: PolicySection[];
}) {
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{props.title}</h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Last updated {DateTime.fromISO(props.updated).toFormat('MMMM d, yyyy')}
        </p>
        <p className="leading-relaxed">{props.intro}</p>
      </header>
      {props.sections.map((s) => (
        <section key={s.heading} className="space-y-2">
          <h2 className="text-lg font-semibold">{s.heading}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
            {s.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ))}
      <Link to="/" className="text-sm text-gold-dark underline dark:text-gold">
        Back to AstroVerse
      </Link>
    </article>
  );
}

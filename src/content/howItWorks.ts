/** Team guide to the site's pages and links, shown on /how-it-works (admins only). */

export interface GuideLink {
  /** The button or link text as visitors see it. */
  name: string;
  /** Where it goes; omitted when it acts on the same page. */
  path?: string;
  /** Who sees it, when not everyone. */
  who?: string;
  what: string;
}

export interface GuideGroup {
  heading: string;
  intro?: string;
  links: GuideLink[];
  /** Extra notes shown under the list. */
  notes?: string[];
}

export interface GuideSection {
  id: string;
  title: string;
  intro: string;
  groups: GuideGroup[];
}

/** The main visitor journey, top to bottom. */
export const JOURNEY: { name: string; path: string; what: string }[] = [
  { name: 'Sign-in', path: '/login', what: 'Google, email link, or continue without an account.' },
  { name: 'Birth form', path: '/start', what: 'Date, time and birthplace.' },
  {
    name: 'Chart page',
    path: '/chart',
    what: 'Wheel, Big Three, share image and every reading button.',
  },
  {
    name: 'Full reading',
    path: '/reading',
    what: 'First section free. Forecast, career, compatibility and horoscope are free too.',
  },
  {
    name: 'Unlock · ₱99',
    path: 'on the reading page',
    what: 'Save the chart, pay by QR, enter the reference number.',
  },
  {
    name: 'Admin approves',
    path: '/admin',
    what: 'Check the reference in GCash, then tap Approve.',
  },
  {
    name: 'Unlocked chart',
    path: '/reading · /charts/…/reading',
    what: 'Whole full reading, AI reading and Save as PDF.',
  },
];

export const SECTIONS: GuideSection[] = [
  {
    id: 'top-bar',
    title: 'Top bar (every page)',
    intro: 'Changes with sign-in status. Hidden when a page is saved as PDF.',
    groups: [
      {
        heading: 'Links',
        links: [
          {
            name: '✦ AstroVerse (logo)',
            path: '/',
            what: 'Home. Signed out: the sign-in page. Signed in: the birth form.',
          },
          {
            name: 'Sign in',
            path: '/login',
            who: 'Signed out',
            what: 'Sign in with Google or an email link.',
          },
          {
            name: 'My charts',
            path: '/charts',
            who: 'Signed in',
            what: 'Saved charts and account settings.',
          },
          { name: 'Sign out', who: 'Signed in', what: 'Signs out on this device.' },
          { name: 'Theme toggle', what: 'Switches between light and dark mode.' },
        ],
      },
    ],
  },
  {
    id: 'getting-a-chart',
    title: 'Getting a chart',
    intro: 'Visitors sign in or skip, enter birth details, and land on their chart page.',
    groups: [
      {
        heading: 'Sign-in page · /login',
        links: [
          { name: 'Email + Send link', what: 'Emails a one-time sign-in link. No password.' },
          { name: 'Continue with Google', what: 'Signs in with a Google account.' },
          {
            name: 'Continue without an account',
            path: '/start',
            what: 'Everything free works without signing in.',
          },
          { name: 'How we handle your data', path: '/privacy', what: 'Opens the Privacy page.' },
        ],
        notes: [
          'After signing in, visitors pass briefly through /auth/callback and return to the site.',
        ],
      },
      {
        heading: 'Birth form · /start (also / when signed in)',
        intro:
          '“Discover your Big Three”: birth date, birth time (exact, approximate or unknown) and birthplace.',
        links: [],
      },
      {
        heading: 'Chart page · /chart',
        links: [
          {
            name: 'Share my Big Three image',
            what: 'A picture of the Sun, Moon and Rising signs to share or download.',
          },
          {
            name: 'Save this chart',
            who: 'Signed in',
            what: 'Saves to My charts. Someone else’s chart needs their permission.',
          },
          {
            name: 'Read your full reading',
            path: '/reading',
            what: 'Planet-by-planet reading. First section free.',
          },
          {
            name: 'See your next two years',
            path: '/forecast',
            what: 'Forecast of major transits.',
          },
          { name: 'Your career reading', path: '/career', what: 'Career themes and timing.' },
          {
            name: 'Check compatibility',
            path: '/compatibility',
            what: 'Compares this chart with another person’s.',
          },
          {
            name: 'Today’s [sign] horoscope',
            path: '/horoscope/[sign]',
            what: 'Daily horoscope for the Sun sign.',
          },
          {
            name: 'House system switch',
            what: 'Changes how houses are drawn. Only when birth time is known.',
          },
          {
            name: 'Copy share link',
            what: 'A link that rebuilds this chart. It includes birth date, time and place.',
          },
          {
            name: 'Edit birth details',
            path: '/start',
            what: 'Back to the form, details filled in.',
          },
        ],
        notes: [
          'Also shows the chart wheel, placements and aspects, with notes when the birth time is unknown or approximate.',
        ],
      },
    ],
  },
  {
    id: 'reading-pages',
    title: 'Reading pages',
    intro:
      'These use the chart the visitor just made. Opened without one, they link back to the form.',
    groups: [
      {
        heading: 'Pages',
        links: [
          {
            name: 'Full reading',
            path: '/reading',
            who: 'First section free; ₱99 for the rest',
            what: 'One section per theme: personality, emotions, love, work and more.',
          },
          {
            name: 'Forecast',
            path: '/forecast',
            what: 'What is active now, then themes and timing for two years.',
          },
          {
            name: 'Career reading',
            path: '/career',
            what: 'Direction, house rulers, work style, strengths, paths, timing.',
          },
          {
            name: 'Compatibility',
            path: '/compatibility',
            what: 'Pick a saved chart or enter the other person’s birth details.',
          },
          {
            name: 'Daily horoscope',
            path: '/horoscope, /horoscope/[sign]',
            what: 'Today’s horoscope for each of the 12 signs.',
          },
          {
            name: 'Zodiac signs',
            path: '/signs, /moon/[sign], /rising/[sign]',
            what: 'What each sign means as Sun, Moon or Rising.',
          },
        ],
      },
      {
        heading: 'Full reading lock',
        links: [
          {
            name: 'Sign in to unlock',
            who: 'Signed out',
            path: '/login',
            what: 'The chart is kept, so the visitor comes back to it.',
          },
          {
            name: 'Save this chart',
            who: 'Signed in, not saved',
            path: '/chart',
            what: 'Opens the chart page with the save form open.',
          },
          {
            name: 'Unlock this chart · ₱99',
            who: 'Saved, not paid',
            what: 'The payment QR and reference number form.',
          },
          {
            name: 'Save as PDF · AI reading',
            who: 'Unlocked',
            what: 'The whole reading, a PDF button and the AI reading link.',
          },
        ],
      },
    ],
  },
  {
    id: 'account-pages',
    title: 'Account pages',
    intro: 'Signed-in only. Signed-out visitors are sent to /login.',
    groups: [
      {
        heading: 'My charts · /charts',
        links: [
          { name: 'New chart', path: '/start', what: 'Opens the birth form.' },
          { name: 'Open', path: '/chart', what: 'Opens that saved chart.' },
          { name: 'Full reading', path: '/reading', what: 'That chart’s full reading.' },
          { name: 'Forecast', path: '/forecast', what: 'That chart’s forecast.' },
          { name: 'Delete', what: 'Deletes the chart and its readings, after a confirm step.' },
          { name: 'Admin dashboard', path: '/admin', who: 'Admins', what: 'Opens the admin page.' },
          {
            name: 'Delete my account',
            path: '/login',
            what: 'Deletes the account and every saved chart, after a confirm step.',
          },
        ],
      },
      {
        heading: 'AI reading · /charts/[chart]/reading',
        intro:
          'From the link on an unlocked full reading. Writes a personal AI reading for that saved chart, saves it, and offers Save as PDF. Opening it again is free.',
        links: [],
      },
      {
        heading: 'Admin · /admin',
        links: [
          { name: 'Payments to check', what: 'Approve or reject each payment reference.' },
          { name: 'Totals', what: 'Users, charts, AI readings, paid readings, revenue.' },
          { name: 'Daily report', what: 'Per-day numbers for 7 or 30 days. Download as CSV.' },
          { name: 'Users', what: 'Search users. Ban, unban or delete an account.' },
          { name: 'How the site works', path: '/how-it-works', what: 'This guide.' },
        ],
      },
    ],
  },
  {
    id: 'footer',
    title: 'Footer (every page)',
    intro: 'The entertainment disclaimer and five links. Unknown addresses show “Page not found”.',
    groups: [
      {
        heading: 'Links',
        links: [
          {
            name: 'Daily horoscope',
            path: '/horoscope',
            what: 'Pick a sign for today’s horoscope.',
          },
          { name: 'Zodiac signs', path: '/signs', what: 'Sun, Moon and Rising sign meanings.' },
          {
            name: 'Support AstroVerse',
            path: '/support',
            what: 'What’s free, a voluntary tip QR, how to unlock.',
          },
          { name: 'Privacy', path: '/privacy', what: 'What data we keep and how to delete it.' },
          { name: 'Terms', path: '/terms', what: 'Rules of use, paid readings and refunds.' },
        ],
      },
    ],
  },
];

/** Free vs paid, per kind of visitor. */
export const ACCESS: { feature: string; signedOut: string; signedIn: string; unlocked: string }[] =
  [
    {
      feature: 'Chart, Big Three, share image',
      signedOut: 'Yes',
      signedIn: 'Yes',
      unlocked: 'Yes',
    },
    {
      feature: 'Forecast, career, compatibility, horoscopes, signs',
      signedOut: 'Yes',
      signedIn: 'Yes',
      unlocked: 'Yes',
    },
    {
      feature: 'Full reading',
      signedOut: 'First section',
      signedIn: 'First section',
      unlocked: 'Whole',
    },
    { feature: 'Save charts', signedOut: 'No', signedIn: 'Yes', unlocked: 'Yes' },
    { feature: 'AI reading', signedOut: 'No', signedIn: 'No', unlocked: 'Yes' },
    { feature: 'Save as PDF', signedOut: 'No', signedIn: 'No', unlocked: 'Yes' },
  ];

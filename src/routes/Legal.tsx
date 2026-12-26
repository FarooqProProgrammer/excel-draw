import { Site } from '../components/landing/Site';

/** Fill these in. While any is empty the pages carry a draft notice. */
const OPERATOR = { name: '', email: '', country: '' };
const UPDATED = '26 December 2026';

const who = OPERATOR.name || '[company or owner name]';
const mail = OPERATOR.email || '[contact email]';
const law = OPERATOR.country || '[country]';
const complete = Boolean(OPERATOR.name && OPERATOR.email && OPERATOR.country);

/** Each entry is a heading and its paragraphs. A nested list is shown as bullets. */
type Clause = [heading: string, ...body: (string | string[])[]];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-');

function Document({ title, intro, clauses }: { title: string; intro: string; clauses: Clause[] }) {
  return (
    <Site title={title}>
      <article className="mx-auto max-w-3xl px-5 sm:px-10 pt-36 pb-24">
        <h1 className="ec-wide text-[clamp(2.25rem,6vw,4rem)] uppercase">{title}</h1>
        <p className="ec-label mt-5">Last updated {UPDATED}</p>
        {!complete && (
          <p role="note" className="mt-6 rounded-xl border border-[var(--color-accent)] p-4">
            Draft. The operator’s details are still missing, and a lawyer has not reviewed this text.
          </p>
        )}
        <p className="mt-8 text-xl text-[var(--color-neutral)]">{intro}</p>
        <nav aria-label="Contents" className="mt-10 border-y border-[var(--color-rule)] py-6">
          <ol className="grid list-decimal gap-x-8 gap-y-2 pl-5 sm:grid-cols-2">
            {clauses.map(([heading]) => (
              <li key={heading}><a href={`#${slug(heading)}`} className="hover:text-[var(--color-accent)]">{heading}</a></li>
            ))}
          </ol>
        </nav>
        {clauses.map(([heading, ...body], i) => (
          <section key={heading} id={slug(heading)} className="pt-10">
            <h2 className="text-2xl font-bold">{i + 1}. {heading}</h2>
            {body.map((part, j) =>
              Array.isArray(part) ? (
                <ul key={j} className="mt-4 list-disc space-y-2 pl-6 text-[var(--color-neutral)]">
                  {part.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : (
                <p key={j} className="mt-4 leading-relaxed text-[var(--color-neutral)]">{part}</p>
              ),
            )}
          </section>
        ))}
      </article>
    </Site>
  );
}

const privacy: Clause[] = [
  ['Who is responsible', `Plotnook is run by ${who}, which decides how the data described here is used. You can reach us at ${mail}.`],
  ['What we collect',
    'What is collected depends on how you use Plotnook.',
    [
      'Account details: the information you give when signing in, such as your name and email address. Sign-in is handled by Clerk.',
      'Your drawings: their titles, contents, any pictures you add to them, preview images and the times they were created and changed.',
      'Technical data: the services that host and run the app may record your IP address, browser type and the time of requests in their logs.',
    ],
    'Reading the public pages does not require an account.'],
  ['What stays in your browser',
    'The app uses your browser’s storage for:',
    [
      'drawings made before an account was required, until you import or remove them;',
      'copies of drawings that have not finished saving;',
      'your theme and dashboard layout;',
      'the connection key, if you pair the app with an assistant.',
    ],
    'Clerk also sets cookies to keep you signed in. The app includes no analytics or advertising trackers.'],
  ['Why we use it',
    'We use this data to sign you in, save and show your drawings, keep the service working and secure, and answer you when you contact us. Where the law asks for a legal basis, these are providing the service you asked for and our legitimate interest in keeping it secure.'],
  ['Who we share it with',
    'We do not sell your data. It is processed by the providers that run the service:',
    ['Clerk, for accounts and sign-in;', 'Supabase, for the drawing database;', 'our web hosting provider, to deliver the app.'],
    'We may also disclose data if the law requires it. These providers may process data in countries other than yours.'],
  ['Connecting an assistant',
    'You can choose to pair Plotnook with an assistant through a program running on your own computer. While paired, it can read, change and delete your drawings, and what it reads may be sent to the company that provides the assistant. Choose Disconnect to end the pairing.'],
  ['Security',
    'Database rules limit each account to reading, changing and deleting its own drawings. People who run the service can access the database. No system is completely secure, so do not put passwords or other secrets on a board.'],
  ['How long we keep it',
    'Drawings are kept until you delete them. Deleting your account does not automatically remove saved drawings: delete them first, or write to us to have them removed. Drawings held only in your browser stay until you clear the site’s data.'],
  ['Your choices and rights',
    'You can export any drawing as a PNG or JSON file and delete it from Your drawings. Depending on where you live, you may also have the right to ask for a copy of your data, to correct or delete it, to object to or limit its use, and to complain to a data protection authority.',
    `Write to ${mail} to use these rights.`],
  ['Children', 'Plotnook is not directed at children under 13, and they should not create an account.'],
  ['Changes to this policy', 'If this policy changes, the new version will appear on this page with a new date.'],
];

const terms: Clause[] = [
  ['These terms', `Plotnook is run by ${who}. By using it you agree to these terms. If you do not agree, please do not use it.`],
  ['The service', 'Plotnook is a whiteboard that runs in your browser. You need an account to draw. It does not currently offer share links or live editing with other people.'],
  ['Your account', 'Give accurate details, keep your sign-in secure and tell us if you think someone else has used your account. You are responsible for what is done through it. You must be at least 13 to create one.'],
  ['Your content',
    'You keep the rights to what you draw and upload. You allow us to store, copy and display it only as far as needed to run the service for you.',
    'Only add material you have the right to use.'],
  ['Acceptable use',
    'Do not:',
    [
      'break the law or infringe someone else’s rights;',
      'store harmful or unlawful material;',
      'try to access other people’s accounts or drawings;',
      'overload, probe or disrupt the service, or spread malicious code through it.',
    ]],
  ['Price', 'There is no charge for Plotnook today and no payment details are asked for. If paid features are added, their price and terms will be shown before you are asked to pay.'],
  ['Other services', 'Sign-in, storage and hosting are provided by other companies, and their own terms may apply to you. An assistant you connect acts on your instructions, and you are responsible for what it does with your drawings.'],
  ['Availability', 'We may change, pause or stop features. The service may be interrupted and data can be lost, so export a copy of anything you cannot afford to lose.'],
  ['Ending use', 'You can stop using Plotnook at any time. We may suspend or close an account that breaks these terms or puts the service or others at risk.'],
  ['No warranty', 'The service is provided as it is and as available, without warranties of any kind, as far as the law allows.'],
  ['Limit of liability', 'As far as the law allows, we are not liable for indirect or consequential losses, including lost data or profit. Nothing in these terms limits rights or liability that the law does not allow to be limited.'],
  ['Governing law', `The law of ${law} applies to these terms, without taking away protections you have where you live.`],
  ['Changes and contact', `We may update these terms and will show the new date here. Continuing to use the service means you accept the update. Questions: ${mail}.`],
];

export const Privacy = () => (
  <Document title="Privacy Policy" intro="This explains what Plotnook stores about you, where it is kept and what you can do about it." clauses={privacy} />
);

export const Terms = () => (
  <Document title="Terms of Service" intro="The rules for using Plotnook, in plain language." clauses={terms} />
);

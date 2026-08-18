const FEATURES = [
  {
    title: 'Interactive lineup builder',
    description:
      'Drag and drop players onto a visual football pitch. Pick from 8 Hattrick formations, set individual orders (offensive, defensive, towards wing or middle) and see a live suitability score on every position.',
  },
  {
    title: 'Tactic-aware auto-optimize',
    description:
      'One click assigns your best XI globally — the optimizer solves the full assignment problem for the selected tactic and play style, so no position steals a player needed for a stronger overall lineup.',
  },
  {
    title: 'Real-time team ratings',
    description:
      'Midfield, left/central/right defense and left/central/right attack ratings update instantly as you change the lineup, orders, tactic or play style. Form, stamina, loyalty and mother-club bonus are all included.',
  },
  {
    title: 'Match predictor with xG',
    description:
      'Compare your ratings against any opponent, tune home advantage and get possession, expected goals and win/draw/loss probabilities computed with a Poisson scoreline model.',
  },
  {
    title: 'Squad audit & release candidates',
    description:
      'A retention score ranks every player by positional quality, versatility, age potential, TSI, form, wage efficiency and availability — making transfer and release decisions easier.',
  },
  {
    title: 'Flexible data import',
    description:
      'Import your roster from CHPP XML, localized CSV exports (Hattrick Organizer, Hattrick Youthclub and more) or JSON — with automatic format and language detection.',
  },
  {
    title: 'BBCode lineup export',
    description:
      'Copy your lineup as a ready-to-paste Hattrick BBCode table including match header, reserves, captain and set-piece taker — perfect for team and forum posts.',
  },
  {
    title: 'Private, local & multilingual',
    description:
      'Everything runs in your browser and is saved locally — no account, no server, no tracking. Interface available in English, Bosnian, German, French and Spanish, with light and dark mode.',
  },
];

const STEPS = [
  'Import your players — upload a CHPP XML or CSV export from Hattrick, paste JSON, or load the built-in sample squad to explore the app.',
  'Create a lineup — choose a name and formation (4-4-2, 3-5-2, 4-3-3 and more).',
  'Build your XI — drag players onto the pitch or click a position to see a ranked list of candidates with recommended individual orders.',
  'Optimize — use Auto-Optimize or Best Formation to let the engine find the strongest lineup and formation for your current squad, tactic and play style.',
  'Analyze & share — check team ratings, predict the match against your opponent’s ratings, and copy the lineup as BBCode for the Hattrick forum.',
];

const FORMATIONS = [
  { name: '4-4-2', note: 'balanced classic with solid wing play' },
  { name: '3-5-2', note: 'midfield control with wing runners' },
  { name: '4-3-3', note: 'attacking width and central midfield trio' },
  { name: '3-4-3', note: 'offensive pressure with three forwards' },
  { name: '4-5-1', note: 'compact midfield, hard to break down' },
  { name: '5-4-1', note: 'defensive wall with wing support' },
  { name: '5-3-2', note: 'defense-first with two strikers' },
  { name: '2-5-3', note: 'all-in midfield overload' },
];

export const FAQ = [
  {
    q: 'What is Hattrick Lineup Assistant?',
    a: 'Hattrick Lineup Assistant is a free, browser-based tool for managers of the online football manager game Hattrick. It imports your real player data, helps you build and optimize lineups with a drag-and-drop pitch, calculates team ratings for all seven sectors, predicts match outcomes and audits your squad for release candidates.',
  },
  {
    q: 'How do I import my Hattrick players?',
    a: 'Use the Import Players button: upload a CHPP XML file, a CSV player export (for example from Hattrick Organizer or Hattrick Youthclub, including Bosnian/Croatian/Serbian localized exports), or paste JSON data directly. The app auto-detects the format, and you can also load a sample squad to try every feature first.',
  },
  {
    q: 'Is my team data safe and private?',
    a: 'Yes. The assistant runs entirely in your browser — player data, lineups and settings are stored only in your browser’s local storage. Nothing is uploaded to a server, no account is needed and nothing is shared with third parties. You can export a JSON backup at any time.',
  },
  {
    q: 'How are team ratings calculated?',
    a: 'Each player’s effective skill is derived from base skills adjusted by form, stamina, loyalty and mother-club bonus. Position-specific contribution weights then distribute that skill across midfield, defense and attack sectors. The selected tactic, play style, individual orders, specialty and experience influence the positional scores, and the match predictor converts sector ratings into expected goals using a Poisson model.',
  },
  {
    q: 'What does Auto-Optimize do?',
    a: 'Auto-Optimize solves the global assignment problem for the chosen formation: it evaluates every available player at every slot (including the best individual order for each), accounts for tactic and play style bonuses, and picks the combination with the highest total score. Injured and suspended players are automatically excluded.',
  },
  {
    q: 'Which formations and tactics are supported?',
    a: 'Eight formations are built in: 3-5-2, 3-4-3, 4-4-2, 4-3-3, 4-5-1, 5-4-1, 5-3-2 and 2-5-3. Tactics include Normal, Pressing, Counter Attacks, Attack on Wings, Attack in the Middle, Play Creatively and Long Shots, combined with defensive, neutral or offensive play style.',
  },
  {
    q: 'Can I share my lineup on the Hattrick forum?',
    a: 'Yes — the Copy BBCode feature generates a Hattrick-formatted table with your starting XI, optional match header, reserves grouped by position, captain and set-piece taker. Paste it directly into a team or forum post.',
  },
  {
    q: 'Is the tool free and open source?',
    a: 'The assistant is completely free to use, and the source code is available on GitHub under the MIT license. If you find it useful, you can support development with the Buy me a coffee button.',
  },
];

export function SeoContent() {
  return (
    <section className="border-t border-border/40 bg-card/30">
      <div className="container mx-auto px-4 py-12 sm:py-16 space-y-14 max-w-5xl">
        {/* Intro */}
        <div className="space-y-4 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            The complete Hattrick lineup builder, rating calculator and match predictor
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Hattrick Lineup Assistant is a free online tool for managers of{' '}
            <strong className="text-foreground font-semibold">Hattrick</strong>, the legendary online
            football manager. Import your squad, build the optimal starting eleven on an interactive
            pitch, compare formations, get real-time midfield, defense and attack ratings, and predict
            match results before match day — all in your browser, with your data staying on your device.
          </p>
        </div>

        {/* Features */}
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-center mb-6">
            Everything a Hattrick manager needs
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="rounded-xl border border-border/60 bg-card p-4 shadow-xs"
              >
                <h4 className="font-semibold text-sm mb-1.5">{feature.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>

        {/* How to use */}
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-center mb-6">
            How to build your optimal Hattrick lineup
          </h3>
          <ol className="space-y-3 max-w-3xl mx-auto list-none counter-reset-none">
            {STEPS.map((step, index) => (
              <li key={index} className="flex gap-3 items-start rounded-xl border border-border/60 bg-card p-3.5">
                <span className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">
                  {index + 1}
                </span>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">{step}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Formations */}
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-center mb-2">
            Supported Hattrick formations
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground text-center max-w-2xl mx-auto mb-6">
            Switch formations at any time — players outside the new formation are kept where possible,
            and the Best Formation tool ranks all eight systems against your current squad.
          </p>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-3xl mx-auto">
            {FORMATIONS.map((formation) => (
              <li
                key={formation.name}
                className="rounded-lg border border-border/60 bg-card px-3 py-2.5 text-center"
              >
                <span className="block font-mono font-bold text-sm text-primary">{formation.name}</span>
                <span className="block text-[10px] text-muted-foreground mt-0.5 leading-snug">
                  {formation.note}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Rating engine */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 sm:p-7 space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
            How the rating engine works
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Team strength in Hattrick is decided by seven sectors: midfield, three defense sectors and
            three attack sectors. This assistant approximates the Hattrick match engine — each
            player&apos;s effective skill combines base skills with form, stamina, loyalty and the
            mother-club bonus, then position-specific weights distribute it across the sectors.
            Individual orders, the team tactic, play style, player specialties and imported position
            ratings (from CSV exports) all feed into the exact score shown on every pitch slot.
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            The match predictor goes one step further: sector attack versus opponent defense produces
            expected goals, and a Poisson scoreline model turns them into win, draw and loss
            probabilities plus a possession estimate — so you can compare lineups objectively before
            setting your orders in the game.
          </p>
        </div>

        {/* FAQ */}
        <div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-center mb-6">
            Frequently asked questions
          </h3>
          <div className="space-y-2 max-w-3xl mx-auto">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-border/60 bg-card px-4 py-3 open:shadow-sm"
              >
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm font-semibold select-none">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground transition-transform duration-200 group-open:rotate-45 shrink-0 text-lg leading-none"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>

        {/* Closing note */}
        <p className="text-center text-[11px] sm:text-xs text-muted-foreground max-w-3xl mx-auto leading-relaxed">
          Hattrick Lineup Assistant is an unofficial fan tool and is not affiliated with Hattrick Ltd.
          Works great alongside Hattrick Organizer, Hattrick Youthclub and other CHPP applications.
          Available in English, Bosanski, Deutsch, Français and Español.
        </p>
      </div>
    </section>
  );
}

'use client';

import { useI18n } from '@/lib/i18n';
import { Sparkles, Layout, Trophy, Cpu, HelpCircle, ArrowRight } from 'lucide-react';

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
    a: 'Yes. The assistant runs entirely in your browser - player data, lineups and settings are stored only in your browser’s local storage. Nothing is uploaded to a server, no account is needed and nothing is shared with third parties. You can export a JSON backup at any time.',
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
    a: 'Yes - the Copy BBCode feature generates a Hattrick-formatted table with your starting XI, optional match header, reserves grouped by position, captain and set-piece taker. Paste it directly into a team or forum post.',
  },
  {
    q: 'Is the tool free and open source?',
    a: 'The assistant is completely free to use, and the source code is available on GitHub under the MIT license. If you find it useful, you can support development with the Buy me a coffee button.',
  },
];

export function SeoContent() {
  const t = useI18n();

  const features = [
    { title: t.featureLineupBuilderTitle, description: t.featureLineupBuilderDesc },
    { title: t.featureAutoOptimizeTitle, description: t.featureAutoOptimizeDesc },
    { title: t.featureTeamRatingsTitle, description: t.featureTeamRatingsDesc },
    { title: t.featureMatchPredictorTitle, description: t.featureMatchPredictorDesc },
    { title: t.featureSquadAuditTitle, description: t.featureSquadAuditDesc },
    { title: t.featureDataImportTitle, description: t.featureDataImportDesc },
    { title: t.featureBbcodeExportTitle, description: t.featureBbcodeExportDesc },
    { title: t.featurePrivacyTitle, description: t.featurePrivacyDesc },
  ];

  const steps = [t.step1, t.step2, t.step3, t.step4, t.step5];

  const formations = [
    { name: '4-4-2', note: t.formation442Note },
    { name: '3-5-2', note: t.formation352Note },
    { name: '4-3-3', note: t.formation433Note },
    { name: '3-4-3', note: t.formation343Note },
    { name: '4-5-1', note: t.formation451Note },
    { name: '5-4-1', note: t.formation541Note },
    { name: '5-3-2', note: t.formation532Note },
    { name: '2-5-3', note: t.formation253Note },
  ];

  const faqs = [
    { q: t.faqQ1, a: t.faqA1 },
    { q: t.faqQ2, a: t.faqA2 },
    { q: t.faqQ3, a: t.faqA3 },
    { q: t.faqQ4, a: t.faqA4 },
    { q: t.faqQ5, a: t.faqA5 },
    { q: t.faqQ6, a: t.faqA6 },
    { q: t.faqQ7, a: t.faqA7 },
    { q: t.faqQ8, a: t.faqA8 },
  ];

  return (
    <section aria-labelledby="seo-heading" className="border-t border-border/40 bg-card/40 backdrop-blur-xs w-full">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 space-y-12 sm:space-y-16 w-full">
        {/* Intro */}
        <div className="space-y-4 text-center max-w-4xl mx-auto">
          <h2 id="seo-heading" className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground">
            {t.seoTitle}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {t.seoDescription}
          </p>
        </div>

        {/* Features */}
        <div className="space-y-6 w-full">
          <div className="flex items-center justify-center gap-2 text-center">
            <Sparkles className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t.featuresTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-border/70 bg-card p-4.5 sm:p-5 shadow-xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-foreground mb-2">{feature.title}</h4>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* How to use */}
        <div className="space-y-6 w-full">
          <div className="flex items-center justify-center gap-2 text-center">
            <Layout className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t.howToTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 w-full">
            {steps.map((step, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4.5 shadow-xs hover:border-primary/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shadow-xs">
                    {index + 1}
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground/40 hidden xl:block" aria-hidden="true" />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Formations */}
        <div className="space-y-6 w-full">
          <div className="text-center space-y-1.5 max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2">
              <Trophy className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {t.formationsSectionTitle}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t.formationsSectionSubtitle}
            </p>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 w-full list-none p-0">
            {formations.map((formation) => (
              <li
                key={formation.name}
                className="rounded-xl border border-border/70 bg-card p-3 text-center hover:border-primary/40 transition-colors flex flex-col justify-center"
              >
                <span className="block font-mono font-bold text-base sm:text-lg text-primary">{formation.name}</span>
                <span className="block text-[11px] text-muted-foreground mt-1 leading-snug">
                  {formation.note}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Rating engine */}
        <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8 space-y-4 shadow-xs w-full">
          <div className="flex items-center gap-2 text-primary">
            <Cpu className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t.engineSectionTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <p>{t.engineSectionP1}</p>
            <p>{t.engineSectionP2}</p>
          </div>
        </div>

        {/* FAQ */}
        <div className="space-y-6 w-full">
          <div className="flex items-center justify-center gap-2 text-center">
            <HelpCircle className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t.faqSectionTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 w-full">
            {faqs.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-border/70 bg-card p-4.5 shadow-xs open:ring-1 open:ring-primary/40 transition-all"
              >
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm sm:text-base font-semibold text-foreground select-none focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 rounded-lg">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-primary transition-transform duration-200 group-open:rotate-45 shrink-0 text-xl font-bold leading-none ml-2"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40 pt-3">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        {/* Closing note */}
        <div className="text-center pt-4 border-t border-border/40">
          <p className="text-xs text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            {t.seoDisclaimer}
          </p>
        </div>
      </div>
    </section>
  );
}

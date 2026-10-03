'use client';

import { useI18n } from '@/lib/i18n';
import { Sparkles, Layout, Trophy, Cpu, HelpCircle, ArrowRight, BookOpen, Layers } from 'lucide-react';
import { FAQ } from '@/lib/faq-data';

export { FAQ };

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

  const formationMatrix = [
    { name: '3-5-2', focus: 'Midfield possession & wing balance', control: 'High (3 IM + 2 W)', tactic: 'Normal / AIM' },
    { name: '2-5-3', focus: 'Heavy offensive pressure', control: 'High (3 IM + 2 W)', tactic: 'Attack on Wings / Play Creatively' },
    { name: '4-4-2', focus: 'Classic balanced wing-play', control: 'Moderate (2 IM + 2 W)', tactic: 'Normal / Attack on Wings' },
    { name: '5-3-2', focus: 'Counter-attack with dual strikers', control: 'Low-to-Moderate (3 IM)', tactic: 'Counter-Attacks' },
    { name: '5-4-1', focus: 'Lockdown defense with solo striker', control: 'Moderate (2 IM + 2 W)', tactic: 'Counter-Attacks / Pressing' },
    { name: '4-5-1', focus: 'Midfield lock & compact defending', control: 'High (3 IM + 2 W)', tactic: 'Long Shots / Counter-Attacks' },
    { name: '3-4-3', focus: 'Triple striker pressure & direct attack', control: 'Moderate (2 IM + 2 W)', tactic: 'Normal / Attack on Wings' },
    { name: '4-3-3', focus: 'Defensive solidity with triple attack', control: 'Moderate (3 IM)', tactic: 'Normal / Long Shots' },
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
          <h2 id="seo-heading" className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight text-foreground">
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
            <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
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
                  <h4 className="font-normal text-sm sm:text-base text-foreground mb-2">{feature.title}</h4>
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
            <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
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
                  <span className="shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground font-normal text-sm flex items-center justify-center shadow-xs">
                    {index + 1}
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground/40 hidden xl:block" aria-hidden="true" />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        </div>

        {/* GEO & AI Search Knowledge Base */}
        <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8 space-y-6 shadow-xs w-full">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
                {t.geoOverviewTitle}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {t.geoOverviewSubtitle}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 pt-2">
            <div className="rounded-xl border border-border/50 bg-background/50 p-4 space-y-1.5">
              <dt className="text-sm font-normal text-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                {t.geoMidfieldTerm}
              </dt>
              <dd className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.geoMidfieldDesc}
              </dd>
            </div>

            <div className="rounded-xl border border-border/50 bg-background/50 p-4 space-y-1.5">
              <dt className="text-sm font-normal text-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                {t.geoTacticsTerm}
              </dt>
              <dd className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.geoTacticsDesc}
              </dd>
            </div>

            <div className="rounded-xl border border-border/50 bg-background/50 p-4 space-y-1.5">
              <dt className="text-sm font-normal text-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                {t.geoSpecialtiesTerm}
              </dt>
              <dd className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.geoSpecialtiesDesc}
              </dd>
            </div>

            <div className="rounded-xl border border-border/50 bg-background/50 p-4 space-y-1.5">
              <dt className="text-sm font-normal text-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                {t.geoPredictionTerm}
              </dt>
              <dd className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.geoPredictionDesc}
              </dd>
            </div>
          </dl>
        </div>

        {/* Formations Grid */}
        <div className="space-y-6 w-full">
          <div className="text-center space-y-1.5 max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2">
              <Trophy className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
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
                <span className="block font-mono font-normal text-base sm:text-lg text-primary">{formation.name}</span>
                <span className="block text-[11px] text-muted-foreground mt-1 leading-snug">
                  {formation.note}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Tactical Formation Matrix Table */}
        <div className="space-y-4 w-full">
          <div className="flex items-center gap-2 text-foreground">
            <Layers className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-normal tracking-tight">
              {t.formationGuideTitle}
            </h3>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground font-normal">
                <tr>
                  <th scope="col" className="px-4 py-3 font-normal">{t.colFormation}</th>
                  <th scope="col" className="px-4 py-3 font-normal">{t.colFocus}</th>
                  <th scope="col" className="px-4 py-3 font-normal">{t.colMidfieldControl}</th>
                  <th scope="col" className="px-4 py-3 font-normal">{t.colRecommendedTactic}</th>
                </tr>
              </thead>
              <tbody className="divide-y border-border/40">
                {formationMatrix.map((item) => (
                  <tr key={item.name} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-normal text-primary whitespace-nowrap">{item.name}</td>
                    <td className="px-4 py-3 text-foreground font-normal">{item.focus}</td>
                    <td className="px-4 py-3 text-muted-foreground font-normal">{item.control}</td>
                    <td className="px-4 py-3 text-muted-foreground font-normal whitespace-nowrap">{item.tactic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rating engine */}
        <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8 space-y-4 shadow-xs w-full">
          <div className="flex items-center gap-2 text-primary">
            <Cpu className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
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
            <h3 className="text-xl sm:text-2xl font-normal tracking-tight text-foreground">
              {t.faqSectionTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 w-full">
            {faqs.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-border/70 bg-card p-4.5 shadow-xs open:ring-1 open:ring-primary/40 transition-all"
              >
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm sm:text-base font-normal text-foreground select-none focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 rounded-lg">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-primary transition-transform duration-200 group-open:rotate-45 shrink-0 text-xl font-normal leading-none ml-2"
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
        <div className="text-center pt-4 border-t border-border/40 space-y-2">
          <p className="text-xs text-muted-foreground max-w-3xl mx-auto leading-relaxed font-normal">
            {t.seoDisclaimer}
          </p>
          <p className="text-xs text-muted-foreground/80 font-normal">
            {t.footerCreatedBy}{' '}
            <a
              href="https://rberet.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-primary transition-colors underline decoration-border/60 underline-offset-2 font-normal"
            >
              Adi Glibanović - Redberet
            </a>{' '}
            ·{' '}
            <a
              href="https://ariona.tech"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-primary transition-colors underline decoration-border/60 underline-offset-2 font-normal"
            >
              Ariona RB
            </a>{' '}
            · <span className="font-normal">2026 - Lukavac, Bosnia and Herzegovina</span> ·{' '}
            <a
              href="mailto:rberet@rberet.com"
              className="text-primary hover:underline transition-colors font-mono font-normal"
            >
              rberet@rberet.com
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

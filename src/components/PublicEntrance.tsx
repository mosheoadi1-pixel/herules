import type { ReactNode } from 'react';
import { BeforePlay, MasqueradeArt, MaskMark } from './Masquerade';

const chapters = [
  ['entranceDiscover', 'entranceDiscoverText'],
  ['entranceChat', 'entranceChatText'],
  ['entrancePlay', 'entrancePlayText'],
] as const;

export function PublicEntrance({ t, lang, children }: { t: (key: string) => string; lang: 'he' | 'en'; children: ReactNode }) {
  return <div className="public-entrance">
    <section className="entrance-hero" aria-labelledby="entrance-title">
      <div className="entrance-copy">
        <p className="entrance-kicker"><MaskMark/>{t('entranceLabel')}</p>
        <h1 id="entrance-title">{t('entranceTitle')} <span>{t('entranceAccent')}</span></h1>
        <p className="entrance-lead">{t('entranceLead')}</p>
        {children}
        <a className="entrance-explore" href="#public-journey">{t('entranceExplore')} <span aria-hidden="true">↓</span></a>
      </div>
      <MasqueradeArt inscription={t('entranceInscription')}/>
    </section>
    <section id="public-journey" className="entrance-journey" tabIndex={-1} aria-labelledby="entrance-steps">
      <h2 id="entrance-steps">{t('entranceStepsTitle')}</h2>
      <ol className="entrance-chapters">
        {chapters.map(([name, detail]) => <li key={name}>
          <h3>{t(name)}</h3>
          <p>{t(detail)}</p>
        </li>)}
      </ol>
      <BeforePlay t={(he, en) => lang === 'he' ? he : en} community/>
      <a className="entrance-explore" href="#public-sign-in">{t('entranceTop')} <span aria-hidden="true">↑</span></a>
    </section>
  </div>;
}

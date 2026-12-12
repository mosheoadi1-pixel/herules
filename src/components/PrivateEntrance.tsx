import type { ReactNode } from 'react';
import { BeforePlay, MaskMark } from './Masquerade';

export function PrivateEntrance({ t, children }: { t: (he: string, en: string) => string; children: ReactNode }) {
  return <>
    <div className="private-entrance">
      <div className="private-entry-copy">
        <p className="private-kicker"><MaskMark/>{t('הזמנה פרטית לשניים', 'A private invitation for two')}</p>
        <h1 id="private-entry-title" tabIndex={-1}>{t('היא מובילה.', 'She leads.')} <span>{t('את הקצב קובעים יחד.', 'You set the pace together.')}</span></h1>
        <p className="private-lead">{t('משחק פרטי למבוגרים שאוהבים מתח, אמון ומשחקי שליטה. כל משימה היא הזמנה.', 'A private game for adults drawn to tension, trust, and power play. Every mission is an invitation.')}</p>
        {children}
      </div>
      <div className="private-portrait" aria-hidden="true">
        <div className="masquerade-curtain masquerade-curtain-left"/>
        <div className="masquerade-curtain masquerade-curtain-right"/>
        <div className="nocturne-mask"/>
      </div>
    </div>
    <BeforePlay t={t}/>
  </>;
}

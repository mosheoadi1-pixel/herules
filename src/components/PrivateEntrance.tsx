import type { ReactNode } from 'react';
import { BeforePlay, MasqueradeArt, MaskMark } from './Masquerade';
import { StoryIllustration } from './PrivateStory';

export function PrivateEntrance({ t, children }: { t: (he: string, en: string) => string; children: ReactNode }) {
  return <>
    <div className="private-entrance">
      <div className="private-entry-copy">
        <p className="private-kicker"><MaskMark/>{t('ספריית מלכת הפיות · לשניים', 'The Fairy Queen’s Library · For two')}</p>
        <h1 id="private-entry-title" tabIndex={-1}>{t('היא מובילה.', 'She leads.')} <span>{t('את הקצב קובעים יחד.', 'You set the pace together.')}</span></h1>
        <p className="private-lead">{t('משחק פרטי למבוגרים שאוהבים מתח, אמון ומשחקי שליטה. כל משימה היא הזמנה.', 'A private game for adults drawn to tension, trust, and power play. Every mission is an invitation.')}</p>
        {children}
      </div>
      <MasqueradeArt inscription={t('הזמנה לשניים', 'An invitation for two')} illustration={<StoryIllustration/>}/>
    </div>
    <BeforePlay t={t}/>
  </>;
}

import { useId, useRef } from 'react';
import type { ReactNode } from 'react';

type Translate = (he: string, en: string) => string;

export function MaskMark() {
  return <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 3c10 5 16 0 22 6C30 3 36 8 46 3c-2 11-8 17-14 17-4 0-5-4-8-4s-4 4-8 4C10 20 4 14 2 3Z"/>
    <path d="M9 9c3 0 6 1 9 4-4 1-7 0-9-4Zm30 0c-3 0-6 1-9 4 4 1 7 0 9-4Z"/>
  </svg>;
}

export function MasqueradeArt({ inscription, illustration }: { inscription: string; illustration?: ReactNode }) {
  return <div className="masquerade-art" aria-hidden="true">
    <div className="masquerade-curtain masquerade-curtain-left"/>
    <div className="masquerade-curtain masquerade-curtain-right"/>
    <div className="masquerade-frame"/>
     {illustration??<div className="masquerade-envelope">
      <div className="masquerade-fold"/>
      <div className="masquerade-seal"><MaskMark/></div>
      <span className="masquerade-inscription">{inscription}</span>
     </div>}
  </div>;
}

export function ScreenVeil({ t }: { t: Translate }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  return <>
    <button ref={trigger} type="button" className="quiet veil-trigger" aria-haspopup="dialog" aria-controls={id} onClick={() => dialog.current?.showModal()}>
      <MaskMark/>{t('כיסוי מסך', 'Cover screen')}
    </button>
    <dialog ref={dialog} id={id} className="screen-veil" aria-labelledby={`${id}-title`}
      onCancel={event => event.preventDefault()} onClose={() => trigger.current?.focus()}>
      <div className="screen-veil-body">
        <h2 id={`${id}-title`}>{t('המסך מכוסה', 'Screen covered')}</h2>
        <p>{t('הכיסוי מסתיר את התוכן בכרטיסייה הזו בלבד. הוא לא משהה פעילות, מנתק אתכם או מוחק היסטוריה.', 'This covers the content in this tab only. It does not pause activity, sign you out, or clear history.')}</p>
        <button type="button" autoFocus onClick={() => dialog.current?.close()}>{t('חזרה למסך', 'Reveal screen')}</button>
      </div>
    </dialog>
  </>;
}

export function BeforePlay({ t, community = false }: { t: Translate; community?: boolean }) {
  return <details className="before-play">
    <summary><MaskMark/><span>{t('לפני שמתחילים לשחק', 'Before you play')}</span></summary>
    <dl>
      <div>
        <dt>{t('קובעים את הגבולות יחד', 'Set limits together')}</dt>
        <dd>{t('מי שמוביל/ה מציע/ה את הקצב; כל משתתף יכול לסרב, לשנות את דעתו או לעצור. קבעו מראש מילת עצירה או סימן שקל לזהות.', 'The person leading can suggest the pace. Anyone can decline, change their mind, or stop. Agree on a clear safeword or signal before you begin.')}</dd>
      </div>
      <div>
        <dt>{t('שומרים על דיסקרטיות', 'Agree on discretion')}</dt>
        <dd>{community
          ? t('במסיבת מסכות או במפגש חילופי זוגות, בקשו הסכמה מכל מי שמעורב לפני שמצטרפים, מצלמים או משתפים פרטים.', 'At a masquerade or a swinging meetup, ask everyone involved before joining in, taking photos, or sharing details.')
          : t('החליטו יחד מה נשאר ביניכם. בקשו רשות לפני צילום, שמירה או שיתוף של משהו אישי.', 'Decide together what stays between you. Ask before recording, saving, or sharing anything personal.')}</dd>
      </div>
      <div>
        <dt>{t('דואגים אחד לשני', 'Make room for care')}</dt>
        <dd>{t('דברו מראש על אמצעי הגנה ובדיקות למחלות מין. בסוף, שאלו מה היה נעים ומה כל אחד צריך עכשיו.', 'Talk about barriers and STI testing beforehand. Afterwards, check in about what felt good and what each person needs now.')}</dd>
      </div>
    </dl>
  </details>;
}

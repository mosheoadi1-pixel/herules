import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../api';

type Translate = (he: string, en: string) => string;
type Contact = { email: string | null; coordinator: string | null; phone: string | null };

export function SkipToContent({ t }: { t: Translate }) {
  return <a className="skip-to-content" href="#main-content"
    onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>
    {t('דילוג לתוכן הראשי', 'Skip to main content')}
  </a>;
}

export function AccessibilityStatement({ t, publicMode = false }: { t: Translate; publicMode?: boolean }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [contact, setContact] = useState<Contact>();
  const [failed, setFailed] = useState(false);
  const load = () => {
    setFailed(false);
    void api('/accessibility').then(setContact).catch(() => setFailed(true));
  };
  useEffect(() => {
    if (window.location.hash === '#accessibility') {
      dialog.current?.showModal();
      load();
    }
  }, []);
  return <>
    <button ref={trigger} type="button" className="quiet accessibility-statement-link" aria-haspopup="dialog" aria-controls={id}
      onClick={() => { dialog.current?.showModal(); if (!contact) load(); }}>
      {t('הצהרת נגישות', 'Accessibility statement')}
    </button>
    <dialog id={id} ref={dialog} className="accessibility-statement" aria-labelledby={`${id}-title`}
      onClose={() => {
        if (window.location.hash === '#accessibility') {
          history.replaceState(history.state, '', location.pathname + location.search);
          trigger.current?.focus();
        }
      }}>
      <h2 id={`${id}-title`}>{t('הצהרת נגישות', 'Accessibility statement')}</h2>
      <p>{t('אנו פועלים להנגשת האתר לפי תקן ישראלי ת״י 5568 חלק 1 ברמה AA.',
        'We are working toward Level AA of Israeli Standard SI 5568 Part 1.')}</p>
      <h3>{t('התאמות באתר', 'Accessibility features')}</h3>
      <ul>
        <li>{t('דילוג לתוכן הראשי וסימון נראה של מיקוד המקלדת.',
          'A skip-to-content link and visible keyboard focus.')}</li>
        <li>{t('תוויות לשדות והודעות שגיאה בטקסט.', 'Labeled inputs and text error messages.')}</li>
        {publicMode && <li>{t('אפשרות להוסיף תיאור לתמונת הפרופיל.', 'A description field for profile photos.')}</li>}
        <li>{t('תמיכה בעברית ובאנגלית והתחשבות בהעדפת הפחתת תנועה.',
          'Hebrew and English support and respect for reduced-motion preferences.')}</li>
      </ul>
      {publicMode && <>
        <h3>{t('חלופה לאימות במצלמה', 'Camera verification alternative')}</h3>
        <p>{t('אם אינכם יכולים לבצע את תנועות הראש בזמן שנקבע, בחרו באפשרות אימות באמצעות מסמך מזהה.',
          'If the timed head movements are not accessible to you, choose ID document verification instead.')}</p>
      </>}
      <h3>{t('דיווח על קושי או בקשת התאמה', 'Report a barrier or request an accommodation')}</h3>
      {contact ? <>
        {contact.coordinator && <p>{t('רכז/ת נגישות', 'Accessibility coordinator')}: <bdi>{contact.coordinator}</bdi></p>}
        {contact.email && <p><a href={`mailto:${contact.email}`}><bdi>{contact.email}</bdi></a></p>}
        {contact.phone && <p><a href={`tel:${contact.phone.replace(/[ ()-]/g, '')}`}><bdi>{contact.phone}</bdi></a></p>}
        {!contact.email && !contact.phone && <p>{t('פרטי הקשר לנגישות טרם הוגדרו באתר.', 'Accessibility contact details have not yet been configured.')}</p>}
      </> : failed ? <>
        <p role="alert">{t('לא ניתן לטעון את פרטי הקשר כרגע.', 'Contact details could not be loaded.')}</p>
        <button type="button" onClick={load}>{t('ניסיון חוזר', 'Retry')}</button>
      </> : <p role="status">{t('טוענים פרטי קשר…', 'Loading contact details…')}</p>}
      <button type="button" autoFocus onClick={() => dialog.current?.close()}>{t('סגירה', 'Close')}</button>
    </dialog>
  </>;
}

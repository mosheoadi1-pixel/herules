import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Mission, Session, User } from '../../server/app';
import { form, type Action, type Draft, type Run, type Translate } from '../app-shared';
import { Button } from './Button';
import { MaskMark } from './Masquerade';
import { PinButton } from './Trophies';
import './invitation-editor.css';

type MissionsTabProps = {
  s: Session; u: User; wife: boolean; play: boolean; paired?:boolean; storybook?: boolean; current: Mission | undefined; lang: 'he' | 'en';
  t: Translate; label: (key: string) => string; date: (at: number) => string; run: Run; action: Action;
  editing: string; setEditing: Dispatch<SetStateAction<string>>;
  personaCategory?: (persona: 'strict' | 'playful' | 'caring') => void;
  draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>;
  composerOpen: boolean; setComposerOpen: Dispatch<SetStateAction<boolean>>; setTab: (tab: string) => void;
  sequence: string[]; setSequence: Dispatch<SetStateAction<string[]>>;
  autoProgress: boolean; setAutoProgress: Dispatch<SetStateAction<boolean>>;
  drawnFollowup: string; setDrawnFollowup: Dispatch<SetStateAction<string>>;
};

export function MissionsTab({ s, wife, play, paired, storybook, current, lang, t, label, date, run, action, editing, setEditing, draft, setDraft, composerOpen, setComposerOpen, setTab, sequence, setSequence, autoProgress, setAutoProgress, drawnFollowup, setDrawnFollowup, personaCategory }: MissionsTabProps) {
  const privateStory = storybook && !paired;
  const [adjusting, setAdjusting] = useState('');
  const [savedDraft, setSavedDraft] = useState<{ sessionId: string; missionId?: string }>();
  const savedCardRef = useRef<HTMLElement>(null);
  const savedStatusRef = useRef<HTMLParagraphElement>(null);
  const savedHere = privateStory && wife && savedDraft?.sessionId === s.id;
  const savedMission = savedHere ? s.missions.find(m => m.id === savedDraft?.missionId) : undefined;
  const draftOptionsRef = useRef<HTMLDetailsElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const privateInput = privateStory ? {dir:'auto',pattern:'.*\\S.*'} : {};
  const starters = [
    {
      title: t('שיר אחד בשבילי', 'One song for me'),
      text: t('בחר שיר שמזכיר לך אותנו. נשמע אותו יחד, ובסוף תגלה לי איזה רגע שלנו עלה לך בראש.', 'Pick a song that reminds you of us. Let’s listen together, then tell me which moment came to mind.'),
    },
    {
      title: t('תן לי לבחור', 'Let me choose'),
      text: t('יש לך דקה להציע לי שני דייטים קטנים בבית. אני אבחר אחד, ואתה תדאג לפרטים. בלי קניות, רק עם מה שיש לנו.', 'You have one minute to pitch me two little dates at home. I’ll pick one and you’ll take care of the details. No shopping, just what we have.'),
    },
    {
      title: t('כאילו רק הכרנו', 'As if we just met'),
      text: t('תאר לך שרק עכשיו נפגשנו. איך היית מזמין אותי לצאת? שלח לי שורת פתיחה אחת שתגרום לי לחייך.', 'Imagine we’ve just met. How would you ask me out? Send me one opening line that’ll make me smile.'),
    },
  ];
  const visibility = draft.surprise
    ? draft.secret
      ? t('ההזמנה תישאר סודית עד המסירה. אז הוא יבחר אם לפתוח אותה.', 'He won’t see the invitation until delivery. Then he can choose whether to open it.')
      : t('אם תתזמני מסירה, הוא יראה מעטפה סגורה ואת השעה. אחרי המסירה הוא יבחר אם לפתוח אותה.', 'If you schedule it, he’ll see a sealed envelope and the delivery time. Once it arrives, he can choose whether to open it.')
    : draft.secret
      ? t('רק את תראי את הטיוטה עד המסירה.', 'Only you can see this draft until delivery.')
      : t('הוא יוכל לקרוא את הטיוטה כבר כשתשמרי אותה. כדי להסתיר אותה עד המסירה, סמני ״סודית״ באפשרויות המתקדמות.', 'He can read this draft as soon as you save it. To hide it until delivery, select “Secret” in Advanced options.');
  useLayoutEffect(() => {
    if (!savedHere) return;
    const card = savedCardRef.current;
    const details = card?.closest('details');
    if (details) details.open = true;
    (card ?? savedStatusRef.current)?.focus();
  }, [savedDraft, savedHere]);
  const openComposer = () => {
    setComposerOpen(true);
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#mission-composer input')?.focus());
  };
 const missionTitle=(m:Mission)=>lang==='en'?(m.titleEn??m.title):m.title;
 const missionBody=(m:Mission)=>lang==='en'?(m.textEn??m.text):m.text;
  const privatePlayer = privateStory && !wife;
  const latestApproval = privatePlayer ? s.missions.reduce<Mission | undefined>((latest, m) =>
    m.status === 'approved' && m.revision === s.revision && (!latest || (m.approvedAt ?? 0) > (latest.approvedAt ?? 0))
      ? m : latest, undefined) : undefined;
  const reactions = {
    loved: t('אהבתי מאוד','Loved it'),
    liked: t('אהבתי','Liked it'),
    ok: t('היה בסדר','It was OK'),
  };
  const missionForm = (m: Mission) => <form key={m.submissionVersion ?? 0} onSubmit={e=>{
    const b=form(e);
    void run(()=>action('complete',{mission:m.id,text:b.completion,expectedVersion:m.submissionVersion??0}));
  }}>
    {privatePlayer && <p role="status" id={`completion-help-${m.id}`}>
      {m.status==='revision'
        ? m.completionStyle==='simple'
          ? t('המשימה חזרה לתיקון. אחרי התיקון לחץ שוב על ״סיימתי״.','She requested a revision. Select Done again after making the change.')
          : t('המשימה חזרה לתיקון. עדכן את הדיווח הקודם ושלח אותו שוב.','She requested a revision. Update your previous report and send it again.')
        : m.completionStyle==='simple'
          ? t('קיבלת את ההזמנה. כשתסיים, לחץ על ״סיימתי״ כדי לשלוח לבדיקה.','You accepted. When you finish, select Done to send it for review.')
          : t('קיבלת את ההזמנה. כשתסיים, כתוב מה עשית ושלח לה לבדיקה.','You accepted. When you finish, describe what you did and send it to her for review.')}
    </p>}
    {m.completionStyle!=='simple'&&<label>{t('דיווח ביצוע כתוב','Written completion')}
      <textarea name="completion" required maxLength={4000} defaultValue={m.completion||''} dir="auto"
        aria-describedby={privatePlayer?`completion-help-${m.id}`:undefined}
        onInput={privatePlayer?e=>e.currentTarget.setCustomValidity(e.currentTarget.value.trim()?'':t('כתוב מה עשית לפני השליחה.','Describe what you did before submitting.')):undefined}/>
    </label>}
    <Button className={privatePlayer?'primary':undefined} disabled={!play}>{m.completionStyle==='simple'?t('סיימתי','Done'):t('שליחת ביצוע','Submit completion')}</Button>
  </form>;
  const stylePicker=(value:string,onChange?:(value:string)=>void)=><label>{t('אופן סיום','Completion style')}<select name="completionStyle" {...(onChange?{value,onChange:(e:React.ChangeEvent<HTMLSelectElement>)=>onChange(e.target.value)}:{defaultValue:value})}><option value="simple">{t('פשוט — סיימתי, ואז בדיקה','Simple — Done, then review')}</option><option value="written">{t('דיווח כתוב ובדיקה','Written report and review')}</option></select></label>;
  const draftSavedText = t('הטיוטה נשמרה. ההזמנה טרם נשלחה.', 'Draft saved. The invitation has not been sent.');
  const confirmDraftSave = (missionId?: string) => {
    if (privateStory) setSavedDraft({sessionId:s.id,missionId});
  };
  const draftOptions = <>
    {stylePicker(draft.completionStyle??'simple',completionStyle=>setDraft({...draft,completionStyle}))}
    <div className="row">
      <label>{t('נקודות לאישור ביצוע','Points on approved completion')}<input type="number" inputMode="numeric" min={0} max={100} value={draft.points} onChange={e=>setDraft({...draft,points:Number(e.target.value)})}/></label>
      <label className="check"><input type="checkbox" checked={draft.secret} onChange={e=>setDraft({...draft,secret:e.target.checked})}/>{t('סודית עד שליחה מפורשת, מסירה מתוזמנת או מסירה בהתקדמות אוטומטית בסדר ההזמנות שהפעלת','Secret until sent explicitly, delivered on schedule, or delivered by opted-in automatic sequence progression')}</label>
    </div>
    <label className="check"><input type="checkbox" checked={!!draft.surprise} onChange={e=>setDraft({...draft,surprise:e.target.checked})}/>{t('הזמנת הפתעה — התוכן ייחשף רק בבחירתו','Surprise invitation — content is revealed only by his choice')}</label>
    {draft.surprise&&<label>{t('קטגוריה להצגה','Category to display')}<input {...privateInput} placeholder={privateStory?t('למשל, דייט בבית','For example, a date at home'):undefined} value={draft.category??''} required maxLength={80} onChange={e=>setDraft({...draft,category:e.target.value})}/></label>}
  </>;
  const saveDraft = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let missionId: string | undefined = editing || undefined;
    const ok = await run(async () => {
      const result = await action(editing?'edit':'mission',{...draft,...(editing?{mission:editing}:{})});
      if (typeof result?.mission?.id === 'string') missionId = result.mission.id;
      setDraft({title:'',text:'',points:5,secret:false});
      setEditing('');
      setComposerOpen(false);
      if (draftOptionsRef.current) draftOptionsRef.current.open = false;
    });
    if (ok) confirmDraftSave(missionId);
  };
  const saveReplacement = async (event: React.FormEvent<HTMLFormElement>, mission: Mission) => {
    const b = form(event);
    let missionId: string | undefined;
    const ok = await run(async () => {
      const result = await action('replace',{mission:mission.id,title:b.title,text:b.text,points:Number(b.points),secret:b.secret==='on',completionStyle:b.completionStyle});
      if (typeof result?.mission?.id === 'string') missionId = result.mission.id;
    });
    if (ok) confirmDraftSave(missionId);
  };
  return <>
  {!current&&<div className="section-title"><h2>{t('ההזמנות שלכם','Your invitations')}</h2></div>}
   {!current&&!latestApproval&&<div className="empty"><p>{wife?t('אין כרגע הזמנה פעילה.','There’s no active invitation.'):t('הזמנה חדשה תופיע כאן כשהיא תישלח.','A new invitation will appear here when it’s sent.')}</p></div>}
  <div className="guided-cards">{[...(current?[current]:[]),...(latestApproval?[latestApproval]:[]),...s.missions.filter(m=>m.id!==current?.id&&m.id!==latestApproval?.id)].map(m=>{
    const focused=m.id===current?.id, hidden=!wife&&m.surprise&&!m.revealedAt;
    const canAdjust=!wife&&!hidden&&['pending','acknowledged','revision'].includes(m.status);
    const adjustmentId=`adjust-${m.id}`;
    const saved = savedMission?.id === m.id && m.status === 'draft';
    const stage = privateStory && !wife && m.surprise && ['queued','pending'].includes(m.status)
      ? hidden ? (m.sealed ? 'scheduled' : 'sealed') : 'revealed'
      : undefined;
    return <section key={m.id} aria-label={focused?t('ההזמנה הנוכחית','Current invitation'):undefined}>
      <details className={focused?'current-invitation':'other-invitation'} open={focused||(!current&&latestApproval===m)?true:undefined}>
        <summary>{focused?t('ההזמנה הנוכחית','Current invitation'):<><bdi>{hidden?t('הזמנת הפתעה','Surprise invitation'):missionTitle(m)}</bdi>{m.chapter&&<> · {t('פרק','Chapter')}</>} · {label(m.status)}</>}</summary>
        <article className="panel invitation-card" data-invitation-stage={stage} id={`mission-${m.id}`} tabIndex={-1} ref={saved?savedCardRef:undefined} aria-labelledby={saved?`mission-title-${m.id}`:undefined} aria-describedby={saved?`draft-saved-${m.id}`:undefined}>
           <p className="invitation-status">{(focused||stage==='scheduled'||stage==='sealed')&&<MaskMark/>}{stage==='scheduled'?t('מעטפה ממתינה למסירה','Envelope awaiting delivery'):stage==='sealed'?t('מעטפה חתומה','Sealed envelope'):label(m.status)}</p>
          <h3 id={saved?`mission-title-${m.id}`:undefined}><bdi>{hidden?t('הזמנת הפתעה','Surprise invitation'):missionTitle(m)}</bdi></h3>
          {saved&&<p className="storybook-note" id={`draft-saved-${m.id}`} role="status">{draftSavedText}</p>}
          {hidden?<>{m.sealed?<p className={stage?'storybook-note':undefined}>{t(`ההזמנה חתומה במעטפה עד ${date(m.revealsAt??0)}.`,`This invitation is sealed until ${date(m.revealsAt??0)}.`)}</p>:<>{m.category&&<p>{t('קטגוריה','Category')}: <bdi>{m.category}</bdi></p>}<p className={stage?'storybook-note':undefined}>{t('חשיפה אינה הסכמה להשתתף.','Revealing does not mean accepting.')}</p></>}{m.status==='pending'&&<Button className={stage==='sealed'?'primary':undefined} disabled={!play} onClick={()=>void run(()=>action('reveal',{mission:m.id}))}>{t('חשיפת ההזמנה','Reveal invitation')}</Button>}</>:<p className="preserve"><bdi>{missionBody(m)}</bdi></p>}
          {stage==='revealed'&&m.status==='pending'&&<p className="storybook-note">{t('המעטפה נפתחה. קרא את ההזמנה ואת הגבולות לפני שתחליט אם לקבל אותה.','The envelope is open. Read the invitation and its boundaries before deciding whether to accept.')}</p>}
          {m.scheduledAt&&<p className="small">{t('זמן מסירה מתוכנן','Scheduled delivery')}: <bdi>{date(m.scheduledAt)}</bdi></p>}
          {m.completion&&!(privatePlayer&&m.status==='revision')&&<blockquote className="preserve"><bdi>{m.completion}</bdi></blockquote>}
          {privatePlayer&&!hidden&&m.status==='pending'&&<p className="small">
            {m.completionStyle==='simple'
              ? t('אם תבחר לקבל, בסיום תוכל ללחוץ על ״סיימתי״.','If you accept, select Done when you finish.')
              : t('אם תבחר לקבל, בסיום תתבקש לכתוב מה עשית.','If you accept, you’ll write a report when you finish.')}
            {m.points>0&&<> · {t(`${m.points} נקודות לאחר אישור`,`${m.points} pts on approval`)}</>}
          </p>}
          {privatePlayer&&m.status==='submitted'&&<p className="storybook-note" role="status">
            {t('הביצוע נשלח לבדיקה. כאן תראה אם היא אישרה או ביקשה תיקון.','Sent for review. Her approval or revision request will appear here.')}
          </p>}
          {privatePlayer&&m.status==='approved'&&m.revision===s.revision&&<div>
            <p role="status">{m.points>0?t(`הביצוע אושר ונוספו לך ${m.points} נקודות.`,`Approved. You earned ${m.points} pts.`):t('הביצוע אושר.','Completion approved.')}</p>
            <p id={`feedback-${m.id}`}>{t('איך היה לך? (לא חובה)','How was it for you? (optional)')}</p>
            <div className="row" role="group" aria-labelledby={`feedback-${m.id}`}>
              {(['loved','liked','ok'] as const).map(adoration=><Button key={adoration}
                aria-pressed={m.adoration===adoration} className={m.adoration===adoration?'primary':undefined}
                onClick={()=>void run(()=>action('adore',{mission:m.id,adoration}))}>{reactions[adoration]}</Button>)}
            </div>
            {m.adoration&&<p className="small" role="status">{t('המשוב נשמר','Feedback saved')}: {reactions[m.adoration]}</p>}
            <p><a href="#reflection-repeat">{t('מה תרצה לשנות או להשאיר מחוץ למשחק בפעם הבאה?','What would you change or leave out next time?')}</a></p>
          </div>}
  {m.adjustment&&<div><p>{m.adjustment.reason==='softer'?t('התבקשה גרסה עדינה יותר','A softer version was requested'):t('התבקשה התאמה להזמנה','An adjustment was requested')}</p>{m.adjustment.note&&<blockquote className="preserve">{m.adjustment.note}</blockquote>}</div>}
  {m.replaces&&<p><a href={`#mission-${m.replaces}`}>{t('ההזמנה המקורית נשמרה ללא שינוי','Original invitation preserved unchanged')}</a> · {t('נדרשות שליחה וקבלה חדשות לפני ביצוע.','Fresh delivery and acknowledgement are required before completion.')}</p>}
  {m.replacementId&&<p>{t('נוצרה טיוטה חלופית וההזמנה הזו בוטלה.','A replacement draft was created and this invitation was cancelled.')} {s.missions.some(v=>v.id===m.replacementId)&&<a href={`#mission-${m.replacementId}`}>{t('להזמנה החלופית','View replacement')}</a>}</p>}
  {m.status==='adjustment'&&<><p className="notice">{wife?t('הביצוע חסום. אפשר לנסח טיוטה חלופית; המקור יבוטל רק לאחר שמירתה. יש לשלוח אותה ולקבל אישור קבלה חדש.','Completion is blocked. Author a replacement draft; the original is cancelled only when it is saved. Send it and wait for fresh acknowledgement.'):t('ממתינים להזמנה חלופית מהאישה. אין צורך לבצע את המקור; אפשר גם לסרב ללא הסבר.','Waiting for a replacement from your wife. You need not complete the original; you may also decline without explanation.')}</p>
   {wife&&<details><summary>{t('יצירת טיוטה חלופית','Create replacement draft')}</summary><form onSubmit={e=>void saveReplacement(e,m)}>
    {stylePicker('simple')}
    <label>{t('כותרת חלופית','Replacement title')}<input name="title" required maxLength={160} defaultValue={m.title}/></label>
    <label>{t('תוכן וגבולות חלופיים','Replacement text and boundaries')}<textarea name="text" required maxLength={4000} defaultValue={m.text}/></label>
    <label>{t('נקודות לאישור ביצוע','Points on approved completion')}<input name="points" type="number" inputMode="numeric" required min={0} max={100} defaultValue={m.points}/></label>
    <label className="check"><input name="secret" type="checkbox" defaultChecked={m.secret}/>{t('סודית עד מסירה','Secret until delivery')}</label>
    <Button disabled={!play}>{t('שמירת טיוטה חלופית בלבד','Save replacement draft only')}</Button>
  </form></details>}</>}
  {wife&&['draft','queued'].includes(m.status)&&<><div className="row"><Button disabled={!play} className="primary" onClick={()=>void run(()=>action('deliver',{mission:m.id}))}>{t('שליחה עכשיו','Send now')}</Button>{m.status==='draft'&&<Button className="quiet" disabled={!play} onClick={()=>{setEditing(m.id);setComposerOpen(true);setDraft({title:m.title,text:m.text,points:m.points,secret:m.secret,completionStyle:m.completionStyle??'written',surprise:m.surprise,category:m.category});setTimeout(()=>{const input=document.querySelector<HTMLInputElement>('#mission-composer input');input?.focus();},0);}}>{t('עריכת טיוטה','Edit draft')}</Button>}</div><form onSubmit={e=>{const b=form(e);void run(()=>action('queue',{mission:m.id,scheduledAt:new Date(String(b.at)).getTime(),...(b.repeat?{repeat:String(b.repeat)}:{})}));}}><label>{t('תזמון לפי השעה המקומית','Schedule in local time')}<input type="datetime-local" name="at" required min={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)}/></label><label>{t('חזרה','Repeat')}<select name="repeat" defaultValue={m.repeat??''} disabled={!!m.repeatOf}>{['', 'daily', 'weekly'].map(value=><option key={value} value={value}>{value===''?t('ללא חזרה','No repeat'):value==='daily'?t('כל יום','Every day'):t('כל שבוע','Every week')}</option>)}</select></label><Button disabled={!play}>{t('תזמון מסירה','Schedule delivery')}</Button></form>{m.repeat&&!m.repeatStopped&&!['approved','cancelled','refused'].includes(m.status)&&<div className="row"><span className="small">{m.repeat==='daily'?t('חוזרת בכל יום','Repeats daily'):t('חוזרת בכל שבוע','Repeats weekly')}</span><Button disabled={!play} className="quiet" onClick={()=>void run(()=>action('repeat-stop',{mission:m.id}))}>{t('עצירת החזרה','Stop repeating')}</Button></div>}</>}
  {!wife&&['acknowledged','revision'].includes(m.status)&&missionForm(m)}
  {m.returnReason&&(!privateStory||m.status==='revision')&&<p className="preserve">{t('הערת תיקון','Revision note')}: <bdi>{m.returnReason}</bdi></p>}
  {!wife&&(['pending','acknowledged','revision','adjustment'].includes(m.status)||((paired||privatePlayer)&&m.status==='submitted'))&&<div className="invitation-actions">
    {m.status==='pending'&&!hidden&&<Button className="primary" disabled={!play} onClick={()=>void run(()=>action('ack',{mission:m.id}))}>{paired?t('קראתי, מאשר קבלה ובוחר להשתתף','Read, acknowledge and choose to participate'):t('קבלת ההזמנה','Accept invitation')}</Button>}
    {canAdjust&&<Button disabled={!play} aria-controls={adjustmentId} aria-expanded={adjusting===m.id} onClick={()=>setAdjusting(adjusting===m.id?'':m.id)}>{t('בקשת שינוי','Request a change')}</Button>}
    <Button disabled={!play&&!paired&&!privatePlayer} onClick={()=>void run(()=>action('refuse',{mission:m.id}))}>{t('סירוב ללא קנס','Decline without penalty')}</Button>
  </div>}
  {canAdjust&&<div id={adjustmentId} hidden={adjusting!==m.id}><form onSubmit={e=>{const b=form(e);void run(()=>action('adjust',{mission:m.id,reason:b.reason,note:b.note})).then(ok=>{if(ok)setAdjusting('');});}}>
    <label>{t('סוג הבקשה','Request type')}<select name="reason"><option value="softer">{t('גרסה עדינה יותר','Softer version')}</option><option value="adjust">{t('התאמה אחרת','Other adjustment')}</option></select></label>
    <label>{t('הערה (לא חובה)','Note (optional)')}<textarea name="note" maxLength={4000}/></label>
    <p>{t('המקור נשמר; הביצוע ימתין להזמנה חלופית ולקבלה חדשה. לסירוב לא נדרש הסבר.','The original is preserved; completion waits for a replacement and fresh acknowledgement. Declining never requires an explanation.')}</p>
    <Button disabled={!play}>{t('בקשת התאמה','Request adjustment')}</Button>
  </form></div>}
  {wife&&m.status==='submitted'&&<div className="row"><Button className="primary" disabled={!play} onClick={()=>void run(()=>action('review',{mission:m.id,approve:true,submissionVersion:m.submissionVersion??0}))}>{t('אישור ונקודות פעם אחת','Approve and award once')}</Button>{paired||privateStory?<details>
    <summary>{t('החזרה לתיקון','Return for revision')}</summary>
    <form onSubmit={e=>{const b=form(e);void run(()=>action('review',{mission:m.id,approve:false,submissionVersion:m.submissionVersion??0,reason:b.reason}));}}>
      <label>{t('סיבה (לא חובה)','Reason (optional)')}<textarea name="reason" maxLength={1000} dir="auto"/></label>
      <Button disabled={!play}>{t('שליחת בקשת תיקון','Send revision request')}</Button>
    </form>
  </details>:<Button disabled={!play} onClick={()=>void run(()=>action('review',{mission:m.id,approve:false,submissionVersion:m.submissionVersion??0}))}>{t('החזרה לתיקון','Return for revision')}</Button>}</div>}
  {wife&&!['approved','cancelled','refused'].includes(m.status)&&<Button disabled={!play} className="quiet" onClick={()=>void run(()=>action('cancel',{mission:m.id}))}>{t('ביטול המשימה','Cancel mission')}</Button>}
  {!hidden&&<details className="invitation-meta">
    <summary>{t('פרטי ההזמנה','Invitation details')}</summary>
    <p className="small"><bdi>{m.points}</bdi> {t('נק׳','pts')} · {t('גרסה','Revision')} <bdi>{m.revision}</bdi></p>
    {m.secret&&<p className="small">{t('תוכן סודי — גלוי לבעל רק לאחר מסירה','Secret content — husband sees it only after delivery')}</p>}
    {wife&&['approved','submitted'].includes(m.status)&&<div className="row"><PinButton s={s} kind="mission" target={m.id} t={t} run={run} action={action}/>{m.completion?.trim()&&<PinButton s={s} kind="completion" target={m.id} t={t} run={run} action={action}/>}</div>}
  </details>}
  </article></details>
  {wife&&focused&&<Button className="invitation-create" disabled={!play} onClick={openComposer}>{editing?t('המשך עריכת הטיוטה','Continue editing the draft'):t('כתיבת הזמנה חדשה','Write a new invitation')}</Button>}
  </section>;
  })}</div>
  <section className="panel"><h3>{t('אווירה למפגש','Session persona')}</h3><p className="small">{t('משפיע על הגוון של כל המפגש.','Affects the tone of the whole session.')}</p><p>{s.persona==='strict'?t('נוקשה','Strict'):s.persona==='playful'?t('משחקית','Playful'):s.persona==='caring'?t('מפנקת','Caring'):t('לא נבחרה','Not selected')}</p>{wife&&<div className="row">{(['strict','playful','caring'] as const).map((persona,i)=><Button key={persona} disabled={!play} aria-pressed={s.persona===persona} onClick={()=>{void run(()=>action('persona',{persona}));personaCategory?.(persona);}}>{[t('נוקשה','Strict'),t('משחקית','Playful'),t('מפנקת','Caring')][i]}</Button>)}</div>}</section>
  <section className="panel"><h3>{t('רעיונות המשך לבחירה','Optional follow-up ideas')}</h3><p>{t('בחירה או הגרלה מציגה רעיון בלבד.','Choosing or drawing only reveals an idea; participation is optional.')}</p>{wife&&<form onSubmit={e=>{const el=e.currentTarget,b=form(e);void run(async()=>{await action('followup',{text:b.text});el.reset();});}}><label>{t('רעיון חדש','New idea')}<textarea name="text" required maxLength={4000}/></label><Button disabled={!play}>{t('הוספת רעיון','Add idea')}</Button></form>}<ul>{(s.followups??[]).map(item=><li key={item}>{item}</li>)}</ul><button type="button" disabled={!s.followups?.length} onClick={()=>setDrawnFollowup(s.followups![Math.floor(Math.random()*s.followups!.length)])}>{t('הגרלת רעיון','Draw an idea')}</button>{drawnFollowup&&<p role="status">{drawnFollowup}</p>}</section>
   {savedHere&&!savedMission&&<p className="storybook-note" ref={savedStatusRef} role="status" tabIndex={-1}>{draftSavedText}</p>}
    {wife&&<details className={`panel${privateStory?' invitation-editor':''}`} open={composerOpen} onToggle={e=>{if(e.target===e.currentTarget)setComposerOpen(e.currentTarget.open);}} id="mission-composer">
     <summary>{editing?t('עריכת טיוטה','Edit draft'):t('משימה חדשה לבחירה','New mission to review')}</summary>
     <form onSubmit={saveDraft}>
       <label>{t('כותרת','Title')}<input ref={titleRef} {...privateInput} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} required maxLength={160}/></label>
       <label>{t('תוכן וגבולות המשימה','Mission text and boundaries')}<textarea dir={privateStory?'auto':undefined} placeholder={privateStory?t('מה תרצי שהוא יעשה? צייני מתי, לכמה זמן ומה מחוץ לתחום.','What would you like him to do? Include when, for how long and what’s off limits.'):undefined} value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})} required maxLength={4000}/></label>
       {privateStory&&!editing&&!draft.title&&!draft.text&&<div className="editor-starters" role="group" aria-labelledby="starter-label">
         <p id="starter-label">{t('כתבי בעצמך או בחרי התחלה וערכי אותה כרצונך.','Write your own or pick a starting point to edit.')}</p>
         {starters.map(starter=><button key={starter.title} type="button" onClick={()=>{
           setDraft({...draft,...starter});
           titleRef.current?.focus();
         }}>{starter.title}</button>)}
       </div>}
       {privateStory&&<p className="editor-settings">
         <span>{draft.completionStyle==='written'?t('דיווח בכתב','Written report'):t('לחיצה על ״סיימתי״','Tap “Done”')}</span>
         <span>{t(`${draft.points} נק׳ לאחר אישור`,`${draft.points} pts on approval`)}</span>
       </p>}
       {privateStory?<details ref={draftOptionsRef} onInvalidCapture={e=>{e.currentTarget.open=true;}}>
         <summary>{t('אפשרויות מתקדמות','Advanced options')}</summary>
         {draftOptions}
       </details>:draftOptions}
       {privateStory&&<p className="editor-visibility" id="draft-visibility" aria-live="polite">{visibility}</p>}
       <Button className="primary" aria-describedby={privateStory?'draft-visibility':undefined} disabled={!play||!!(privateStory&&draft.text&&!draft.text.trim())}>{t('שמירת טיוטה בלבד','Save draft only')}</Button>
       {editing&&<button type="button" className="quiet" onClick={()=>{setEditing('');setDraft({title:'',text:'',points:5,secret:false});}}>{t('ביטול עריכה','Cancel edit')}</button>}
     </form>
     <button className="quiet" onClick={()=>{setTab(privateStory?'inspiration':'library');if(privateStory)requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('.idea-picker input[type=search]')?.focus());}}>{t('פתיחת ספריית ההשראה ←','Open the idea library →')}</button>
     {privateStory&&(draft.title||draft.text)&&<p className="small">{t('בחירת רעיון מהספרייה תחליף את מה שכתבת כאן.','Choosing a library idea will replace what you’ve written here.')}</p>}
   </details>}
  {wife&&<details className="panel"><summary>{t('סדר הזמנות אופציונלי','Optional invitation sequence')}</summary><p>{t('עד שלוש הזמנות קיימות לפי הסדר שתבחרי. אפשר להפעיל שליחה אוטומטית של הטיוטה הבאה בלבד לאחר אישור ביצוע. ללא דילוג; כל הזמנה דורשת קבלה מפורשת, והפתעה דורשת תחילה חשיפה. בחירה ריקה מחזירה להכוונה הרגילה.','Up to three existing invitations in your chosen order. Optionally send only the immediately next draft after you approve a completion. No skipping; each invitation requires explicit acknowledgement, and a surprise must first be revealed. An empty selection restores normal guidance.')}</p><form onSubmit={e=>{e.preventDefault();void run(()=>action('sequence',{missions:sequence.filter(Boolean),autoProgress}));}}>{[0,1,2].map(index=><label key={index}>{t('הזמנה','Invitation')} {index+1}<select value={sequence[index]??''} onChange={e=>setSequence(values=>[0,1,2].map(i=>i===index?e.target.value:values[i]??''))}><option value="">{t('ללא','None')}</option>{s.missions.map(m=><option key={m.id} value={m.id} disabled={sequence.some((id,i)=>i!==index&&id===m.id)}>{missionTitle(m)} · {label(m.status)}</option>)}</select></label>)}<label className="check"><input type="checkbox" checked={autoProgress} onChange={e=>setAutoProgress(e.target.checked)}/>{t('שליחה אוטומטית של הטיוטה הבאה לאחר אישור ביצוע','Automatically send the next draft after I approve a completion')}</label><Button disabled={!play}>{t('שמירת סדר ההזמנות','Save invitation sequence')}</Button></form></details>}
  {!!s.sequence?.length&&<p className="small">{t('הסדר שנבחר','Chosen order')}: {s.sequence.map(id=>s.missions.find(m=>m.id===id)).filter(m=>m!==undefined).map(m=>!wife&&m.surprise&&!m.revealedAt?t('הזמנת הפתעה','Surprise invitation'):missionTitle(m)).join(lang==='he'?' ← ':' → ')}</p>}
  </>;
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api';
import { save, stored, type State, type Translate } from '../app-shared';
import { newPartnerUpdates } from '../notifications';

type Language = 'he'|'en';
type Delivery = 'off'|'connecting'|'browser'|'push'|'failed';

async function worker() {
  if (!navigator.serviceWorker) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (registration?.active) return registration;
  return Promise.race([navigator.serviceWorker.ready, new Promise<undefined>(resolve=>setTimeout(resolve,4000))]);
}

async function connectPush(lang:Language, subscribe:boolean) {
  const registration = await worker();
  if (!registration?.pushManager) return false;
  const {publicKey} = await api('/private/push');
  let subscription = await registration.pushManager.getSubscription();
  const key = subscription?.options.applicationServerKey;
  if (key && btoa(String.fromCharCode(...new Uint8Array(key))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')!==publicKey) {
    if (!subscribe) return false;
    await subscription!.unsubscribe();
    subscription = null;
  }
  if (!subscription && subscribe) subscription = await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
  if (!subscription) return false;
  await api('/private/push',{subscription:subscription.toJSON(),lang});
  return true;
}

async function notify(id:string, lang:Language) {
  const registration = await worker().catch(()=>undefined);
  if (registration?.active) {
    registration.active.postMessage({type:'private-update',id,lang});
    return;
  }
  // Browsers without service workers may still support desktop notifications.
  const alert = new Notification(lang==='he'?'עדכון חדש':'New update',{tag:'hr-private-update'});
  alert.onclick=()=>{window.focus();alert.close();};
}

type Props = {state:State;lang:Language;t:Translate;permission:string;setPermission:(value:NotificationPermission)=>void;children:ReactNode};

export function PrivateAlerts({state,lang,t,permission,setPermission,children}:Props) {
  const preferences=useRef<HTMLDetailsElement>(null);
  const [requesting,setRequesting]=useState(false);
  const preference = `hr-alerts:${state.user.id}`;
  const [enabled,setEnabled] = useState<boolean>(()=>stored(preference,permission==='granted'));
  const [delivery,setDelivery] = useState<Delivery>('off');
  const [retry,setRetry] = useState(0);
  const [example,setExample] = useState(false);
  const seen = useRef<Set<string>|null>(null);
  const [update,setUpdate] = useState('');
  const active = enabled && permission==='granted';

  useEffect(()=>{
    if (!active) return;
    let cancelled=false;
    setDelivery('connecting');
    void connectPush(lang,retry>0||stored(preference,false)).then(push=>{
      if (!cancelled) setDelivery(push?'push':'browser');
    }).catch(()=>{if (!cancelled) setDelivery('browser');});
    return ()=>{cancelled=true;};
  },[active,lang,retry,preference]);

  useEffect(()=>{
    const {next,latest}=newPartnerUpdates(state.sessions,state.user.id,seen.current,true);
    seen.current=next;
    if (!latest) return;
    if (!active&&!document.hidden) setUpdate(latest.id);
    if (active) void notify(latest.id,lang).catch(()=>setDelivery('failed'));
  },[state,lang,active]);
  useEffect(()=>{
    if (!update) return;
    const timer=setTimeout(()=>setUpdate(''),5500);
    return ()=>clearTimeout(timer);
  },[update]);

  async function enable() {
    setRequesting(true);
    try {
      const result=await Notification.requestPermission();
      setPermission(result);
      if (result==='denied' && preferences.current) preferences.current.open=true;
      if (result!=='granted') return;
      save(preference,true);
      setEnabled(true);
      setRetry(n=>n+1);
    } catch {
      setDelivery('failed');
      if (preferences.current) preferences.current.open=true;
    } finally {setRequesting(false);}
  }
  async function disable() {
    setDelivery('connecting');
    try {
      const subscription=await (await worker())?.pushManager?.getSubscription();
      if (subscription) {
        await api('/private/push/off',{endpoint:subscription.endpoint});
        await subscription.unsubscribe();
      }
      save(preference,false);
      setEnabled(false);
      setDelivery('off');
      setExample(false);
    } catch {setDelivery('failed');}
  }
  const blocked=permission==='denied'||permission==='unsupported';
  const enableLabel=t('הפעלת התראות','Enable notifications');
  return <>
    <details className="private-preferences" ref={preferences}>
    <summary>{t('העדפות','Preferences')}</summary>
    <p role="status">{permission==='unsupported'?t('התראות דפדפן דורשות דפדפן תומך וחיבור HTTPS. ב־iPhone פתחו ממסך הבית.','Browser alerts require a supported browser and HTTPS. On iPhone, open the app from the Home Screen.')
      :permission==='denied'?t('הדפדפן חסם התראות. בהגדרות האתר בדפדפן בחרו התראות ← אישור, ואז רעננו את הדף.','Notifications are blocked. In your browser’s site settings, choose Notifications → Allow, then reload.')
      :delivery==='failed'?t('לא ניתן לאשר את הגדרות ההתראות. נסו שוב.','Could not confirm notification settings. Please retry.')
      :!active?t('אפשר לקבל עדכונים מיידיים בלי להציג תוכן אישי.','Get instant alerts without showing private content.')
      :delivery==='push'?t('התראות מופעלות גם כשהכרטיסייה סגורה, כל עוד אתם מחוברים.','Notifications enabled, even with the tab closed while signed in.')
      :delivery==='connecting'?t('ההתראות מתחברות…','Connecting notifications…')
      :t('התראות מופעלות כשהאתר פתוח. אפשר לנסות להפעיל גם ברקע.','Notifications enabled while the site is open. You can retry background delivery.')}</p>
    {!blocked&&<div className="row private-alert-controls">
      {(!active||delivery==='browser'||delivery==='failed')&&<button type="button" disabled={requesting} onClick={()=>void enable()}>{active?t('הפעלת התראות רקע','Enable background alerts'):enableLabel}</button>}
      {active&&<>
        <button type="button" onClick={()=>void notify(crypto.randomUUID(),lang).then(()=>setExample(true)).catch(()=>setDelivery('failed'))}>{t('בדיקת התראה','Test notification')}</button>
        <button type="button" disabled={delivery==='connecting'} onClick={()=>void disable()}>{t('כיבוי התראות','Turn off notifications')}</button>
      </>}
      {example&&<span role="status">{t('בדקו את מרכז ההתראות במכשיר.','Check your device’s notification center.')}</span>}
    </div>}
    {children}
    </details>
    {permission==='default'&&<button type="button" className="private-alert-shortcut" disabled={requesting} onClick={()=>void enable()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 8H4c0-2 2-3 2-8ZM10 20a2.5 2.5 0 0 0 4 0M12 2v1"/>
      </svg>
      {enableLabel}
    </button>}
    {update&&<LiveNotice key={update} t={t}/>}
  </>;
}

function LiveNotice({t}:{t:Translate}) {
  return createPortal(<div className="private-live-notice" role="status">
    {t('יש עדכון חדש במשחק','New game update')}
  </div>,document.querySelector('.private-shell')!);
}

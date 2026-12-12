import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { save, stored } from './app-shared';
import { GameApp } from './GameApp';
import './style.css';
import { PublicEntry, type PublicProviders } from './components/PublicEntry';
import { publicCopy } from './i18n';
import { ScreenVeil } from './components/Masquerade';
import { AccessibilityStatement, SkipToContent } from './components/Accessibility';
import './components/public-entrance.css';
import './components/private-game.css';
import './components/masquerade.css';
import './components/private-nocturne.css';
import './components/private-collections.css';

function App(){
  const [mode,setMode]=useState<'private'|'public'|null>(null);
  const [providers,setProviders]=useState<PublicProviders>({});
  const [lang,setLang]=useState<'he'|'en'>(()=>stored('hr-language','he'));
  const [configError,setConfigError]=useState(false);
  const [protectedEntry,setProtectedEntry]=useState(false);
  const t=(key:string)=>publicCopy[key][lang==='he'?0:1];
  const loadMode=()=>{setConfigError(false);void api('/public/config?include=providers').then(data=>{
    setProviders(data.providers ?? {});setMode(data.mode);
  }).catch(error=>{
    if(error.status!==404){setConfigError(true);return;}
    void api('/private/access').then(data=>{
      setProtectedEntry(data.protected);
      setMode('private');
    }).catch(()=>setConfigError(true));
  });};
  useEffect(loadMode,[]);
  useEffect(()=>{
    if(mode==='private')return;
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==='he'?'rtl':'ltr';
    save('hr-language',lang);
  },[lang,mode]);
  if(mode==='private')return <div className="private-shell"><GameApp protectedEntry={protectedEntry}/></div>;
  const translate = (he: string, en: string) => lang === 'he' ? he : en;
  return <div className={mode==='public'?'public-shell':undefined}>
    <SkipToContent t={translate}/>
    <header className={mode==='public'?'public-header':undefined}>
      <a className="brand" href="/" aria-label={t('entranceHome')}><bdi lang="en">HER RULES</bdi></a>
      <div className="header-controls">
        {mode==='public'&&<ScreenVeil t={(he,en)=>lang==='he'?he:en}/>}
        <button type="button" className="quiet" lang={lang==='he'?'en':'he'} onClick={()=>setLang(lang==='he'?'en':'he')}>{lang==='he'?'English':'עברית'}</button>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className={mode==='public'?'public-main':undefined}>
      {mode==='public'?<PublicEntry lang={lang} providers={providers}/>:configError?<div role="alert" className="notice"><p>{t('entranceConnectionError')}</p><button type="button" onClick={loadMode}>{t('entryRetry')}</button></div>:<p role="status">{t('entranceConnecting')}</p>}
    </main>
    {(mode==='public'||configError) && <footer className="accessibility-footer"><AccessibilityStatement t={translate} publicMode={mode==='public'}/></footer>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(r=>r.update()).catch(()=>{/* Server-backed play still works without installation. */});

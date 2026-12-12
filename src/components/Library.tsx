import { useState, type Dispatch, type SetStateAction } from 'react';
import type { Session } from '../../server/app';
import { categories, suggest, type Idea } from '../library';
import { Roulette } from '../Roulette';
import type { MoodInput } from '../wheels';
import { save, type Translate } from '../app-shared';
import './invitation-editor.css';

type LibraryTabProps = {
  tab: string; s: Session; t: Translate; lang: 'he' | 'en'; label: (key: string) => string;
  library: Idea[]; destinationIdeas: Idea[]; filtered: Idea[];
  category: string; setCategory: Dispatch<SetStateAction<string>>;
  intensity: string; setIntensity: Dispatch<SetStateAction<string>>;
  tag: string; setTag: Dispatch<SetStateAction<string>>;
  query: string; setQuery: Dispatch<SetStateAction<string>>;
  noPrep: boolean; setNoPrep: Dispatch<SetStateAction<boolean>>;
  away: boolean; setAway: Dispatch<SetStateAction<boolean>>;
  onlyFavorites: boolean; setOnlyFavorites: Dispatch<SetStateAction<boolean>>;
  favorites: string[]; setFavorites: Dispatch<SetStateAction<string[]>>;
  favoriteKey?: string;
  recent: string[]; useIdea: (i: Idea) => void; setError: Dispatch<SetStateAction<string>>;
  play: boolean; ended: boolean; mood?: MoodInput; spend: () => Promise<boolean>; configure?: (cost: number) => Promise<boolean>;
};

export function LibraryTab({ tab, s, t, lang, label, library, destinationIdeas, filtered, category, setCategory, intensity, setIntensity, tag, setTag, query, setQuery, noPrep, setNoPrep, away, setAway, onlyFavorites, setOnlyFavorites, favorites, setFavorites, favoriteKey='hr-favorites', recent, useIdea, setError, play, ended, mood, spend, configure }: LibraryTabProps) {
  const [shortOnly, setShortOnly] = useState(false);
  const privateMode = !!configure;
  const results = privateMode && shortOnly ? filtered.filter(idea=>idea.minutes<=5) : filtered;
  const hasFilters = query||category||intensity||tag||noPrep||away||onlyFavorites||(privateMode&&shortOnly);
  const engaged = t(privateMode?'בינונית':'מעורבות','Engaged');
  const noPrepFilter = <label className="check"><input type="checkbox" checked={noPrep} onChange={e=>setNoPrep(e.target.checked)}/>{t(privateMode?'בלי הכנות':'ללא הכנה מראש','Nothing to prepare')}</label>;
  const favoritesFilter = <label className="check"><input type="checkbox" checked={onlyFavorites} onChange={e=>setOnlyFavorites(e.target.checked)}/>{t(privateMode?'רק מועדפים במכשיר הזה':'מועדפים בלבד (במכשיר זה)','Favorites only (this device)')}</label>;
  const awayFilter = <label className="check"><input type="checkbox" checked={away} onChange={e=>setAway(e.target.checked)}/>{t('מחוץ לבית','Away from home')}</label>;
  const roll = () => {
    const idea = suggest(results,recent);
    if(idea) useIdea(idea);
    else setError(privateMode
      ? t('כבר בחרת לאחרונה בכל הרעיונות האלה. נסי להוריד מסנן או לבחור שוב מהכרטיסים.','You’ve picked all these ideas recently. Remove a filter or choose a card again.')
      : t('אין הצעות חדשות במסנן הנוכחי; הרחיבו את הבחירה.','No fresh suggestions in these filters; broaden the selection.'));
  };
  const clearFilters = () => {
    setShortOnly(false);
    setQuery(''); setCategory(''); setIntensity(''); setTag('');
    setNoPrep(false); setAway(false); setOnlyFavorites(false);
  };
  return <><section className={privateMode?'panel idea-picker':'panel'}>
  <h2>{tab==='library'?t('ספריית השראה','Idea library'):tab==='rewards'?t('רעיונות פרסים','Reward ideas'):t('השראת עונשים','Punishments inspiration')}</h2>
  {privateMode&&tab==='library'&&<p>{t('בחרי רעיון ונסחי אותו במילים שלך. הוא ייפתח לעריכה בלי לשלוח דבר.','Pick an idea and make it sound like you. It opens for editing without sending anything.')}</p>}
  {privateMode&&<div className="idea-shortcuts">
    <label className="check"><input type="checkbox" checked={shortOnly} onChange={e=>setShortOnly(e.target.checked)}/>{t('עד 5 דקות','5 minutes or less')}</label>
    {noPrepFilter}{favoritesFilter}
  </div>}
  <div className="library-search">
   <label>{t('חיפוש','Search')}<input type="search" dir="auto" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <div className="filters">
   {tab==='library'&&<label>{t('קטגוריה','Category')}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">{t('הכל','All')}</option>{categories.filter(c=>c!=='rewards'&&c!=='consequences').map(c=><option key={c} value={c}>{label(c)}</option>)}</select></label>}
   <label>{t('עוצמה','Intensity')}<select value={intensity} onChange={e=>setIntensity(e.target.value)}><option value="">{t('הכל','All')}</option><option value="1">{t('עדינה','Gentle')}</option><option value="2">{engaged}</option><option value="3">{t('נועזת','Bold')}</option></select></label>
   </div>
  </div>
  <details className="library-options">
   <summary>{t('מסננים נוספים','More filters')}</summary>
   <label>{t('תג גבול / פעילות','Boundary / activity tag')}<select value={tag} onChange={e=>setTag(e.target.value)}><option value="">{t('הכל','All')}</option>{[...new Set(destinationIdeas.flatMap(i=>i.tags))].map(tag=><option key={tag} value={tag}>{label(tag)}</option>)}</select></label>
   {privateMode?awayFilter:<div className="row">{noPrepFilter}{awayFilter}{favoritesFilter}</div>}
  </details>
  <div className="row library-results">
   <span role="status">{privateMode&&results.length===1?t('רעיון אחד','1 idea'):<><bdi>{results.length}</bdi> {t(privateMode?'רעיונות':'הצעות','ideas')}</>}</span>
   <button type="button" className="quiet" disabled={!hasFilters} onClick={clearFilters}>{t('ניקוי מסננים','Clear filters')}</button>
   <button type="button" className={privateMode?'primary':undefined} disabled={!results.length} onClick={roll}>{t(privateMode?'הגרילי לי רעיון לעריכה':'הצעה אקראית לבדיקה','Roll a suggestion to review')}</button>
  </div>
  {tab==='punishments'&&<>
    <p className="small">{t('תוצאות משחק הן בחירה נפרדת, ולעולם אינן תגובה לסירוב, השהיה או עצירה.','Game outcomes require a separate opt-in and never follow refusal, pause or stop.')}</p>
    <details className="library-options idea-wheel"><summary>{t('פתיחת גלגל הרעיונות','Open the idea wheel')}</summary><Roulette key={s.id} ideas={library} lang={lang} onChoose={useIdea} mood={mood} herPoints={s.herPoints??0} wheelCost={s.wheelCost??0} play={play} ended={ended} spend={spend} configure={configure}/></details>
  </>}
  {!results.length&&<p className="empty" role="status">{away
    ? t(privateMode?'לא נמצאו רעיונות מתאימים שנבדקו למשחק מחוץ לבית. נסי לשנות מסנן או לבטל את הבחירה ב״מחוץ לבית״.':'אין רעיונות שנבדקו מחוץ לבית התואמים למסננים הנוכחיים. אפשר לשנות מסננים או לכבות את האפשרות.','No reviewed away-from-home ideas match the current filters. Change the filters or turn off Away from home.')
    : !privateMode?t('אין רעיונות התואמים למסננים. נסו לשנות את החיפוש או המסננים.','No ideas match these filters. Try changing the search or filters.')
    : onlyFavorites&&!favorites.length?t('עדיין אין מועדפים במכשיר הזה. בטלי את הסינון ולחצי על הסימנייה בכרטיס שאהבת.','No favorites on this device yet. Turn off Favorites only and tap the bookmark on an idea you like.')
    : t('לא נמצאו רעיונות מתאימים. נסי לחפש מילה אחרת או להסיר מסנן.','No ideas match. Try another word or remove a filter.')}</p>}
  </section><div className="cards library">{results.map(i=><article className="panel" key={i.id}>
  <div className="row between"><span className="eyebrow">{label(i.category)}</span><button className="quiet favorite-button" aria-label={favorites.includes(i.id)?t('הסרה ממועדפים','Remove favorite'):t('שמירה במועדפים','Save favorite')} aria-pressed={favorites.includes(i.id)} onClick={()=>{const next=favorites.includes(i.id)?favorites.filter(id=>id!==i.id):[...favorites,i.id];setFavorites(next);save(favoriteKey,next);}}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={favorites.includes(i.id)?'currentColor':'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M6 4h12v16l-6-4-6 4z"/></svg>
  </button></div>
  <p dir={privateMode?'auto':undefined}>{lang==='he'?i.he:i.en}</p>
  {privateMode?<p className="small idea-facts">
    <strong>{i.minutes===1?t('דקה','1 min'):t(`${i.minutes} דקות`,`${i.minutes} min`)}</strong>
    <span>{i.intensity===3?t('נועזת','Bold'):i.intensity===1?t('עדינה','Gentle'):engaged}</span>
    {i.tags.length>0&&<span>{i.tags.map(label).join(', ')}</span>}
    {recent.includes(i.id)&&<span>{t('בחרת לאחרונה','Recently picked')}</span>}
  </p>:<p className="small">{i.minutes} {t('דקות','min')} · {i.intensity===3?t('נועזת','Bold'):i.intensity===1?t('עדינה','Gentle'):engaged} · {i.tags.map(label).join(', ')}</p>}
  <button onClick={()=>useIdea(i)}>{t('בחירה ועריכה','Choose and edit')}</button>
 </article>)}</div></>;
}

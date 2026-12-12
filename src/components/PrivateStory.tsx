import { useState } from 'react';
import { InvitationMark } from './PrivateMarks';
export type StoryPreset = {title: string; text: string};

type PrivateStoryProps = {
  t: (he: string, en: string) => string;
  onChoose: (preset: StoryPreset) => void;
  favorite?: StoryPreset;
  completed: number;
  onCheckIn: () => void;
};

const choices = [
  {
    id: 'start',
    title: ['רק כשאני אומרת', 'Only when I say so'],
    summary: ['בחרי שיר. כשהוא מתחיל, הוא מזמין אותך לרקוד ואת מובילה.', 'Choose a song. On your cue he asks you to dance, and you lead.'],
    minutes: 5,
    text: [
      'הערב, כשנהיה לבד, אני אבחר שיר. חכה עד שאגיד ״עכשיו״, ואז תושיט לי יד ותזמין אותי לרקוד. הפעם אני מובילה. שיר אחד, רק שנינו. אם לא נוח, נשב ונקשיב יחד.',
      'Tonight, when we’re alone, I’ll pick a song. Wait until I say “now,” then offer me your hand and ask me to dance. This time I lead. One song, just us. If dancing doesn’t feel right, we can sit and listen together.',
    ],
  },
  {
    id: 'follow-up',
    title: ['תבקש יפה', 'Ask nicely'],
    summary: ['בקשה אחת בלחישה. את בוחרת אם להיענות או להשאיר טעם של עוד.', 'One whispered request. You decide whether to say yes or leave him wondering.'],
    minutes: 2,
    text: [
      'כשנהיה לבד, תבקש ממני בלחישה דבר קטן שאתה רוצה הערב. תתחיל ב״אפשר בבקשה…״ ואז חכה לתשובה שלי. אולי אגיד כן, אולי אשמור את הרעיון לפעם אחרת. נמשיך רק אם שנינו רוצים.',
      'When we’re alone, whisper one small thing you’d like tonight. Start with “May I please…” and wait for my answer. I might say yes. I might save the idea for another night. We only continue if we both want to.',
    ],
  },
  {
    id: 'duration',
    title: ['לפי הקצב שלי', 'At my pace'],
    summary: ['עשר דקות של פינוק לידיים שלך. את בוחרת את הקצב ואת הלחץ.', 'Ten minutes of attention for your hands. You choose the pace and pressure.'],
    minutes: 10,
    text: [
      'שב לידי ושאל איזו יד אני רוצה שתעסה קודם. תתחיל בעדינות ותן לי להדריך אותך. עד עשר דקות, ואפשר לעצור קודם. בסוף אגיד לך איזה רגע הכי אהבתי, ואני רוצה לשמוע גם מה היה לך נעים.',
      'Sit beside me and ask which hand I’d like you to massage first. Start gently and let me guide you. Up to ten minutes, less if either of us wants to stop. Afterwards I’ll tell you my favorite moment, and I want to hear yours.',
    ],
  },
  {
    id: 'service', minutes: 10,
    title: ['כמו שאני אוהבת', 'Just how I like it'],
    summary: ['הוא מכין לך משקה ומגיש אותו בטקס קטן משלכם.', 'He turns serving your favorite drink into a little ritual.'],
    text: ['שאל אותי מה מתחשק לי לשתות. תבחר ספל יפה ותביא לי את המשקה עם פתק קטן שמתחיל ב״שמתי לב שאת אוהבת…״. אחר כך שב איתי לכמה דקות בלי טלפונים.', 'Ask what I’d like to drink. Choose a beautiful cup and bring it to me with a little note beginning “I noticed you love…” Then sit with me for a few minutes, phones away.'],
  },
  {
    id: 'signal', minutes: 2,
    title: ['הסימן שלנו', 'Our secret signal'],
    summary: ['מבט אחד ביניכם מזמין מחמאה שרק את תשמעי.', 'A look between you invites a compliment meant for your ears only.'],
    text: ['הערב בבית, כשאסתכל לך בעיניים ואגע באוזן שלי, זה הסימן שלך. אם מתאים לך, תתקרב ותלחש לי משהו שאהבת בי היום. אחר כך תורי.', 'Tonight at home, when I look you in the eyes and touch my ear, that’s your cue. If you’re in the mood, come closer and whisper something you loved about me today. Then it’s my turn.'],
  },
  {
    id: 'choice', minutes: 5,
    title: ['שתי הצעות, בחירה אחת', 'Two offers, my choice'],
    summary: ['הוא מציע שתי דרכים לפנק אותך מחר. לך המילה האחרונה.', 'He offers two ways to spoil you tomorrow. You get the last word.'],
    text: ['לפני השינה תציע לי שתי מחוות קטנות שתשמח לעשות בשבילי מחר. אחת שתקל עליי ואחת שתגרום לי לחייך. אני אבחר אחת, או שנשאיר את שתיהן לפעם אחרת.', 'Before bed, offer me two little things you’d enjoy doing for me tomorrow. One to make my day easier, one to make me smile. I’ll choose one or save both for another time.'],
  },
] as const;

export function PrivateStory({t, onChoose, favorite, completed, onCheckIn}: PrivateStoryProps) {
  const [alternate,setAlternate]=useState(false);
  const offset=(completed+(alternate?3:0))%choices.length;
  const tonight=[...choices.slice(offset),...choices.slice(0,offset)].slice(0,3);
  return (
    <section className="storybook tonight-planner" aria-labelledby="private-story-title">
      <div className="tonight-planner-heading">
        <h2 id="private-story-title">{t('תכנון ההזמנה להערב', 'Plan tonight’s invitation')}</h2>
        <p>{t('מה מתחשק לך הערב? בחרי רגע אחד לשניכם. הוא יישאר טיוטה עד שתשלחי.', 'What are you in the mood for? Pick a moment for the two of you. It stays a draft until you send it.')}</p>
      </div>
      <div className="storybook-actions">
        <div className="storybook-choices">
          {tonight.map(({id, title, summary, text, minutes}) => (
            <button key={id} type="button" className="storybook-choice" onClick={() => onChoose({title: t(title[0], title[1]), text: t(text[0], text[1])})}>
              <InvitationMark name={id}/>
              <strong>{t(title[0], title[1])}</strong>
              <small>{t(`${minutes} דקות`,`${minutes} min`)}</small>
              <span>{t(summary[0], summary[1])}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={()=>setAlternate(value=>!value)}>{alternate?t('חזרה לרעיונות הקודמים','Previous ideas'):t('עוד שלושה רעיונות','Three more ideas')}</button>
        <button type="button" onClick={onCheckIn}>{t('איך אנחנו עכשיו?','How are we right now?')}</button>
        {favorite&&<button type="button" onClick={()=>onChoose(favorite)}>
          <span>{t('שימוש בהזמנה אהובה כטיוטה', 'Use a favorite as a draft')}: <bdi>{favorite.title}</bdi></span>
        </button>}
      </div>
    </section>
  );
}

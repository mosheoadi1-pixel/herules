export type StoryPreset = {title: string; text: string};

type PrivateStoryProps = {
  t: (he: string, en: string) => string;
  onChoose: (preset: StoryPreset) => void;
  favorite?: StoryPreset;
};

const choices = [
  {
    id: 'start',
    title: ['רק כשאני אומרת', 'Only when I say so'],
    summary: ['קבעו חלון זמן, ותני לו רמז על מה שמחכה לו כשתיתני את האות.', 'Agree on a time window, then send him a hint while he waits for your signal.'],
    text: [
      'הערב אני בוחרת מתי מתחילים, בין [שעת התחלה] ל[שעת סיום]. עד שאתן את האות, אשאיר לך רק רמז: [רמז]. נסכם מראש מה נעשה, ונתחיל רק כששנינו מוכנים. אם הזמן יעבור, נשאיר את זה לפעם אחרת. כל אחד מאיתנו יכול לעצור בכל רגע.',
      'Tonight, I decide when we begin, between [earliest time] and [latest time]. Until I give the signal, all you get is a hint: [hint]. We’ll agree on what we’re doing first and start only when we’re both ready. If the window closes, we’ll save it for another night. Either of us can stop at any time.',
    ],
  },
  {
    id: 'follow-up',
    title: ['תבקש יפה', 'Ask nicely'],
    summary: ['אם הוא רוצה עוד, תני לו לבקש. את בוחרת מה להציע, והוא מחליט אם לקבל.', 'If he wants more, let him ask. You decide what to offer; he decides whether to accept.'],
    text: [
      'אחרי [מה שסיכמנו לעשות], אם תרצה עוד, תבקש יפה. אם יתחשק לי להמשיך, אציע דבר אחד: [מה נעשה ולכמה זמן]. תדע בדיוק מה אני מציעה לפני שתחליט. אם אחד מאיתנו לא רוצה להמשיך, נסיים שם.',
      'After [what we agreed to do], if you want more, ask nicely. If I’m in the mood, I’ll offer one more thing: [what we’d do and for how long]. You’ll know exactly what I’m offering before you decide. If either of us wants to stop, we stop there.',
    ],
  },
  {
    id: 'duration',
    title: ['לפי הקצב שלי', 'At my pace'],
    summary: ['קבעו כמה זמן תרצו לשחק, ותני לו לעקוב אחר ההנחיות שלך בקצב שלך.', 'Agree on how long you’ll play, then let him follow your cues at your pace.'],
    text: [
      'למשך [מספר דקות], אני קובעת את הקצב. נסכם מראש על [מה נעשה ומה מחוץ לתחום]. חכה להנחיות שלי, ואל תמהר. כשייגמר הזמן נעצור ונדבר על איך היה לשנינו. כל אחד מאיתנו יכול לבקש הפסקה או לסיים קודם.',
      'For [number of minutes], I set the pace. We’ll agree first on [what we’ll do and what’s off-limits]. Wait for my cues. There’s no rush. When time is up, we’ll stop and check in. Either of us can pause or stop early.',
    ],
  },
] as const;

export function PrivateStory({t, onChoose, favorite}: PrivateStoryProps) {
  return (
    <section className="storybook tonight-planner" aria-labelledby="private-story-title">
      <div className="tonight-planner-heading">
        <h2 id="private-story-title">{t('תכנון ההזמנה להערב', 'Plan tonight’s invitation')}</h2>
        <p>{t('בחרי איך תרצי להוביל הערב. כל אפשרות פותחת טיוטה שתוכלי לערוך לפני השליחה.', 'Choose how you’d like to lead tonight. Each option opens a draft you can edit before sending.')}</p>
      </div>
      <div className="storybook-actions">
        <div className="storybook-choices">
          {choices.map(({id, title, summary, text}) => (
            <button key={id} type="button" className="storybook-choice" onClick={() => onChoose({title: t(title[0], title[1]), text: t(text[0], text[1])})}>
              <strong>{t(title[0], title[1])}</strong>
              <span>{t(summary[0], summary[1])}</span>
            </button>
          ))}
        </div>
        {favorite&&<button type="button" onClick={()=>onChoose(favorite)}>
          <span>{t('שימוש בהזמנה אהובה כטיוטה', 'Use a favorite as a draft')}: <bdi>{favorite.title}</bdi></span>
        </button>}
      </div>
    </section>
  );
}

export type StoryPreset = {title: string; text: string};

type PrivateStoryProps = {
  t: (he: string, en: string) => string;
  onChoose: (preset: StoryPreset) => void;
  onWrite: () => void;
};

const choices = [
  {
    id: 'start',
    title: ['השעה של המלכה', 'The Queen’s Hour'],
    summary: ['את בוחרת מתי להתחיל בתוך חלון זמן שקבעתם יחד.', 'Choose when to begin within a window you agree on together.'],
    text: [
      'אני אבחר את רגע ההתחלה בין [שעת התחלה] ל[שעת סיום]. נסכם מראש מה נעשה, ולא נתחיל לפני ששנינו מוכנים. אם החלון ייסגר, נדחה לפעם אחרת. כל אחד מאיתנו יכול לבקש הפסקה או לסיים בכל רגע.',
      'I’ll choose when we begin between [earliest time] and [latest time]. We’ll agree on the activity beforehand and start only when we’re both ready. If the window closes, we’ll leave it for another time. Either of us can pause or stop at any point.',
    ],
  },
  {
    id: 'follow-up',
    title: ['עוד דף אחד', 'One More Page'],
    summary: ['את מציעה המשך אחד ותוכנו גלוי לפני שהוא מחליט אם להסכים.', 'Offer one follow-up and show him exactly what it is before he decides.'],
    text: [
      'אחרי [הפעילות הראשונה], אציע המשך אחד: [מה נעשה ולכמה זמן]. תוכל לקרוא את ההצעה במלואה לפני שתבחר אם להסכים. אם לא תרצה, נסיים אחרי הפעילות הראשונה. גם אחרי הסכמה כל אחד מאיתנו יכול לבקש הפסקה או לסיים.',
      'After [first activity], I’ll offer one follow-up: [what we’ll do and for how long]. You’ll see the full proposal before you decide. If you pass, we’ll end after the first activity. Even after agreeing, either of us can pause or stop.',
    ],
  },
  {
    id: 'duration',
    title: ['הפרק הארוך', 'The Longer Chapter'],
    summary: ['את מובילה קצת יותר זמן, למשך זמן שקבעתם יחד מראש.', 'Take the lead a little longer, for a duration you agree on in advance.'],
    text: [
      'אוביל את [הפעילות שסיכמנו עליה] למשך [מספר דקות], לפי מה שקבענו מראש. בסוף הזמן נסיים ונבדוק איך היה לשנינו. כל אחד מאיתנו יכול לבקש הפסקה או לסיים מוקדם יותר.',
      'I’ll lead [the activity we agree on] for [number of minutes], as agreed beforehand. When time is up, we’ll stop and check in about how it felt. Either of us can pause or end the chapter early.',
    ],
  },
] as const;

export function StoryIllustration() {
  return (
    <svg className="storybook-art" viewBox="0 0 320 216" aria-hidden="true" focusable="false">
      <circle cx="160" cy="103" r="80" fill="currentColor" opacity=".07"/>
      <circle cx="160" cy="103" r="69" fill="none" stroke="currentColor" strokeDasharray="1 6" opacity=".35"/>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {/* An open book, with a ribbon marking the next page. */}
        <path d="M160 165c-21-17-48-22-76-17v35c29-4 55 1 76 14 21-13 47-18 76-14v-35c-28-5-55 0-76 17v32Z"/>
        <path d="M84 156l-9 3v31c32-4 63 0 85 13 22-13 53-17 85-13v-31l-9-3M95 159c18-2 35 2 51 10m-51-1c18-2 35 2 51 10m-51-1c18-2 35 2 51 10m28-18c16-8 33-12 51-10m-51 19c16-8 33-12 51-10"/>
        <path d="M194 158v31l6-5 6 2v-31" fill="currentColor" fillOpacity=".16"/>
        {/* A tiny crowned fairy with seed-shaped wings and a wand. */}
        <path d="M110 88c-16-1-26-13-27-29 16 4 28 12 30 26m-6 6c-13 7-24 3-29-3 8-5 17-7 28-2m8 3c7-9 18-12 26-11-2 11-11 18-24 18"/>
        <circle cx="115" cy="77" r="6"/>
        <path d="m110 70-3-8 6 3 3-7 3 7 6-2-4 8m-8 13c-1 11-4 16-10 22 9 4 17 3 26-1-7-6-11-13-13-21m-4 24-3 11m11-12 5 10m-5-28 17 4 14-13"/>
        <path d="M155 70v13m-6-7h12"/>
        {/* A bookish dragon with a folded wing and a curling tail. */}
        <path d="M192 121c-15-6-19-18-15-29 3-9 10-15 17-19l-5-11 11 6 6-10 2 13 13 5 6 10-12 5-11-2c-10 7-12 15-7 22 6 7 20 7 28 3 9-5 10-15 4-20 13 4 18 17 10 27-9 12-34 17-53 9-11-5-18-13-16-23"/>
        <path d="M181 119c-14-3-24-15-22-29 8 4 18 7 23 17m-11-9 5 13m28-29h1m13 2h1m-18 38 3 9m7-7 4 8"/>
        <path d="M63 114v14m-7-7h14m183-59v14m-7-7h14m-96-31v12m-6-6h12"/>
        <path d="M60 161c-16-10-22-22-21-36 11 4 18 12 20 22m2 11c-10-1-20 2-27 9 12 3 22 0 29-7m197 1c16-10 22-22 21-36-11 4-18 12-20 22m-2 11c10-1 20 2 27 9-12 3-22 0-29-7"/>
      </g>
      <g fill="currentColor" opacity=".55">
        <circle cx="64" cy="78" r="2"/><circle cx="142" cy="52" r="2"/>
        <circle cx="232" cy="54" r="2"/><circle cx="256" cy="104" r="2"/>
        <circle cx="91" cy="127" r="2"/><circle cx="148" cy="133" r="2"/>
        <circle cx="267" cy="120" r="2"/>
      </g>
    </svg>
  );
}

export function PrivateStory({t, onChoose, onWrite}: PrivateStoryProps) {
  return (
    <section className="storybook" aria-labelledby="private-story-title">
      <header className="storybook-hero">
        <div>
          <p className="storybook-eyebrow">{t('העמוד של הערב', 'Tonight’s page')}</p>
          <h2 id="private-story-title">{t('ספריית מלכת הפיות', 'The Fairy Queen’s Library')}</h2>
          <p>{t('הפיה השאירה לך מפתח בין הדפים. הספרן, שהוא במקרה דרקון, מוכן לשנות כלל אחד הערב. איזה כלל תבחרי?', 'A fairy left you a key between the pages. The librarian, who happens to be a dragon, will allow one change to the rules tonight. Which will you choose?')}</p>
        </div>
        <StoryIllustration />
      </header>
      <div className="storybook-actions">
        <div className="storybook-choices">
          {choices.map(({id, title, summary, text}) => (
            <button key={id} type="button" className="storybook-choice" onClick={() => onChoose({title: t(title[0], title[1]), text: t(text[0], text[1])})}>
              <strong>{t(title[0], title[1])}</strong>
              <span>{t(summary[0], summary[1])}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onWrite}>{t('כתבי פרק משלך', 'Write your own chapter')}</button>
      </div>
      <p className="storybook-note">{t('בחירה פותחת טיוטה שאפשר לערוך לפני השליחה. מלאי את הפרטים שבסוגריים לפי מה שסיכמתם יחד.', 'Choosing opens a draft you can edit before sending. Fill in the brackets with what you agree on together.')}</p>
    </section>
  );
}

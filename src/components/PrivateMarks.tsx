const symbols: Record<string, string> = {
  missions: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 2v7m-3.5-3.5h7',
  messages: 'M3 5h18v14H3zM3 6l9 7 9-7M3 18l6-7m12 7-6-7',
  inspiration: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  dashboard: 'M3 7l5 5 4-8 4 8 5-5-2 10H5zM6 20h12',
  rewards: 'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C1 9 6-2 12 9c11 0 6-11 0 0',
  updates: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
  more: 'M5 11l1 1-1 1-1-1zM12 11l1 1-1 1-1-1zM19 11l1 1-1 1-1-1z',
};

export function AreaMark({name}:{name:string}) {
  return <svg className="area-mark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
    <path d={symbols[name]}/>
  </svg>;
}

// Small engravings for the six invitation cards.
const engravings: Record<string,string> = {
  start: 'M32 63V27l38-9v36M32 34l38-9M32 63c0 8-19 14-19 5s19-14 19-5ZM70 54c0 8-19 14-19 5s19-14 19-5ZM53 75q9 5 18-2',
  'follow-up': 'M15 47Q26 43 38 34Q43 31 50 37Q56 31 63 35Q73 43 85 47Q50 90 15 47ZM15 47Q30 50 42 45Q49 49 57 45Q68 50 85 47M34 52Q50 57 65 52M36 61q11 7 22 4',
  duration: 'M29 18h42M29 82h42M33 22c0 21 17 21 17 28S33 58 33 78h34c0-20-17-21-17-28s17-7 17-28ZM39 32h22L50 45ZM36 76l14-11 14 11M50 55v6',
  service: 'M19 41h52q-2 30-26 30T19 41ZM71 45c20-8 18 17-7 15M15 74q31 9 61 0M36 33c-10-10 10-9 1-21M49 32c-9-7 11-12 1-19M60 34q-5-5 2-11M28 48q2 10 9 13',
  signal: 'M10 50Q49 10 90 50Q47 90 10 50ZM35 50a15 15 0 1 0 30 0a15 15 0 1 0-30 0M50 39q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11ZM50 23v-8M29 27l-4-7M71 27l4-7',
  choice: 'M25 30l39-10 13 53-39 9ZM38 26l5-10 37 12-6 21M51 64Q27 44 41 41Q46 40 48 45Q50 37 56 38Q67 40 51 64ZM33 36l2 2 2-4M64 68l3 2 1-4',
};

export function InvitationMark({name}:{name:string}) {
  return <svg className="invitation-mark" viewBox="0 0 160 100" fill="none" stroke="currentColor" aria-hidden="true">
    <g transform="translate(30)">
      <circle cx="50" cy="50" r="46" opacity=".32" strokeDasharray="1 4"/>
      <path d="M4 43a46 46 0 0 1 92 0M4 57a46 46 0 0 0 92 0" opacity=".46"/>
      <path d={engravings[name]} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M0 39Q1 49 9 50Q1 51 0 61Q-1 51-9 50Q-1 49 0 39M100 39Q101 49 109 50Q101 51 100 61Q99 51 91 50Q99 49 100 39" fill="currentColor"/>
      <path d="M-13 50h-14m140 0h14" opacity=".65"/>
    </g>
  </svg>;
}

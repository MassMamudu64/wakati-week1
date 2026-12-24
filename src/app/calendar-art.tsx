/** Decorative only. Dates and available times come from the booking calendar. */
export default function CalendarArt() {
  return <svg className="calendarArt" aria-hidden="true" viewBox="0 0 360 284" fill="none">
    <circle cx="179" cy="141" r="128" fill="var(--accent)"/>
    <g transform="rotate(-9 159 146)" stroke="var(--panel)" strokeWidth="5" strokeLinejoin="round">
      <rect x="65" y="63" width="208" height="172" rx="20" fill="var(--panel)"/>
      <rect x="58" y="54" width="208" height="172" rx="20" fill="var(--surface)"/>
      <path d="M58 96h208M107 38v32m109-32v32" strokeLinecap="round"/>
      {Array.from({length:12},(_,i) =>
        <rect key={i} x={80+i%4*44} y={112+Math.floor(i/4)*36} width="26" height="22"
          rx="5" stroke="none" fill={i===5?'var(--action)':'var(--accent)'}/>)}
      <path d="m130 159 4 4 8-9" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <circle cx="257" cy="200" r="61" stroke="var(--panel)" strokeWidth="5" fill="var(--time)"/>
    <path d="M257 162v38l26 15" stroke="var(--panel)" strokeWidth="7" strokeLinecap="round"/>
    <path d="M307 38v26m-13-13h26M36 186v20m-10-10h20" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round"/>
  </svg>;
}

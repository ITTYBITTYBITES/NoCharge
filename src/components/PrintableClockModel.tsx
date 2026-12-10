/** Local, monochrome vector model. Hour hand advances continuously with minutes. */
export function PrintableClockModel({ hour, minute, explanation }: { hour: number; minute: number; explanation: string }) {
  const digital = `${hour}:${String(minute).padStart(2, '0')}`;
  return <figure className="printable-clock-model">
    <svg viewBox="0 0 200 200" role="img" aria-label={`Analog clock showing ${digital}. Short hour hand and long minute hand.`}>
      <circle cx="100" cy="100" r="94" fill="white" stroke="black" strokeWidth="2" />
      {Array.from({ length: 60 }, (_, i) => <line key={i} x1="100" y1="8" x2="100" y2={i % 5 === 0 ? 18 : 12} stroke="black" strokeWidth={i % 5 === 0 ? 2 : 1} transform={`rotate(${i * 6} 100 100)`} />)}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1; const radians = n * Math.PI / 6;
        return <text key={n} x={100 + 71 * Math.sin(radians)} y={100 - 71 * Math.cos(radians)} textAnchor="middle" dominantBaseline="central" fontSize="16" fill="black">{n}</text>;
      })}
      <line x1="100" y1="100" x2="100" y2="57" stroke="black" strokeWidth="6" strokeLinecap="round" transform={`rotate(${(hour % 12) * 30 + minute / 2} 100 100)`} />
      <line x1="100" y1="100" x2="100" y2="38" stroke="black" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minute * 6} 100 100)`} />
      <circle cx="100" cy="100" r="4" fill="black" />
    </svg>
    <figcaption><strong>Analog and digital model</strong><br /><span className="printable-digital-clock" aria-label={`Digital time ${digital}`}>{digital}</span><p>{explanation}</p></figcaption>
  </figure>;
}

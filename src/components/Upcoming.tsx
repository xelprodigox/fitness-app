/** Liste "Was hier noch hinkommt" – nur während der Bauphase. */
export function Upcoming({ items }: { items: { phase: number; text: string }[] }) {
  return (
    <ul className="upcoming">
      {items.map((item) => (
        <li key={item.text}>
          <span className="upcoming-phase">Phase {item.phase}</span>
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

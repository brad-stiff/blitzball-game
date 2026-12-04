type Props = {
  logs: string[]
}

export default function EventLog({ logs }: Props) {
  return (
    <div className="event-log" aria-live="polite">
      {logs.length === 0 ? (
        <div className="event-empty">Match events will show up here.</div>
      ) : (
        logs.map((line, i) => (
          <div key={`${i}-${line.slice(0, 12)}`} className="event-line">
            {line}
          </div>
        ))
      )}
    </div>
  )
}

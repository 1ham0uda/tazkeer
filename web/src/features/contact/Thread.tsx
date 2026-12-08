import type { Reply } from "./definitions";

/** A message and its replies, oldest first. Text is shown as typed (pre-wrap), never as HTML. */
export function Thread({ locale, first, replies, labels }: { locale: string; first: Reply; replies: Reply[]; labels: { team: string; user: string } }) {
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return (
    <ol className="thread">
      {[first, ...replies].map((r, i) => (
        <li key={i} className={`thread-item is-${r.author}`}>
          <p className="thread-meta">
            <strong>{r.author === "team" ? labels.team : labels.user}</strong> · <time dateTime={r.createdAt}>{date.format(new Date(r.createdAt))}</time>
          </p>
          <p className="thread-body" dir="auto">
            {r.body}
          </p>
        </li>
      ))}
    </ol>
  );
}

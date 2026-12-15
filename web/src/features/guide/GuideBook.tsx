"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { searchGuide, type GuideSection } from "@tazkeer/core/guide/guide";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";
import { TaskBody } from "./GuideHost";

/** The whole guide with a search box. Rendered on the server; searching only hides what does not match. */
export function GuideBook({ guide, locale, t }: { guide: GuideSection[]; locale: string; t: Dictionary["guide"] }) {
  const [query, setQuery] = useState("");
  const found = useMemo(() => searchGuide(guide, query), [guide, query]);
  return (
    <>
      <label className="field guide-search">
        <span>{t.searchLabel}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} autoComplete="off" />
      </label>
      {!query.trim() && (
        <nav aria-label={t.contents}>
          <ul className="guide-contents">
            {guide.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`}>{x.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p role="status" className={found.length ? "visually-hidden" : "muted"}>
        {found.length ? "" : t.none}
      </p>
      {found.map((x) => (
        <section key={x.id} id={x.id} className="guide-section">
          <h2>{x.title}</h2>
          <div className="guide-tasks">
            {x.tasks.map((task) => (
              <article key={task.id} id={task.id} className="panel guide-task">
                <TaskBody task={task} />
                {task.go && (
                  <Link className="guide-try" href={`/${locale}${task.go === "/" ? "" : task.go}`}>
                    {t.tryIt} <Icon name="arrow-end" size={16} />
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

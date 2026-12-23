import { Fragment, type ReactNode } from "react";

/**
 * Renders the agreement text (a small Markdown subset: headings, paragraphs, bold,
 * lists and tables). Bracketed fields like [full legal name] show as blanks to fill in.
 */

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined)
      out.push(<strong key={`${key}-${i++}`}>{inline(m[1], `${key}-${i}`)}</strong>);
    else
      out.push(
        <span
          key={`${key}-${i++}`}
          className="rounded bg-[var(--surface)] px-1 text-[var(--muted)]"
        >
          [{m[2]}]
        </span>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

export function Agreement({ body }: { body: string }) {
  const text = body.replace(/\\([[\]])/g, "$1");
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed">
      {blocks.map((b, n) => {
        const k = `b${n}`;
        const t = b.trim();
        if (!t) return null;
        if (t.startsWith("# "))
          return (
            <h3 key={k} className="font-display text-3xl">
              {t.slice(2)}
            </h3>
          );
        if (t.startsWith("## "))
          return (
            <h4 key={k} className="mt-3 font-display text-xl">
              {t.slice(3)}
            </h4>
          );
        const lines = t.split("\n");
        if (lines.every((l) => l.trim().startsWith("|"))) {
          const [head, , ...rows] = lines;
          return (
            <table key={k} className="w-full border-collapse text-left">
              <thead>
                <tr>
                  {cells(head).map((c, i) => (
                    <th
                      key={i}
                      className="border-b border-[var(--line)] py-1 pr-3 text-[11px] uppercase tracking-wider text-[var(--muted)]"
                    >
                      {inline(c, `${k}h${i}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, j) => (
                  <tr key={j}>
                    {cells(r).map((c, i) => (
                      <td
                        key={i}
                        className="border-b border-[var(--line)] py-1.5 pr-3 align-top"
                      >
                        {inline(c, `${k}r${j}c${i}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }
        if (lines.every((l) => l.startsWith("- ")))
          return (
            <ul key={k} className="ml-5 list-disc">
              {lines.map((l, i) => (
                <li key={i}>{inline(l.slice(2), `${k}l${i}`)}</li>
              ))}
            </ul>
          );
        return (
          <p key={k}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l, `${k}p${i}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Fills the order's known fields into the agreement text. */
export function fillAgreement(
  body: string,
  o: { beat: string; artist: string; method: string | null },
) {
  const fill = (s: string, field: string, value: string | null) =>
    value ? s.split(`\\[${field}\\]`).join(value) : s;
  let s = body;
  s = fill(s, "beat title", o.beat);
  s = fill(s, "título del beat", o.beat);
  s = fill(s, "stage name", o.artist);
  s = fill(s, "nombre artístico", o.artist);
  s = fill(s, "Western Union / Zelle / PayPal", o.method);
  return s;
}

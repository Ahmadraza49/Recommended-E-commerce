// Shared layout for the simple text pages (Help, Returns, Terms, Contact, Careers).
// sections = [{ title, paragraphs?: string[], items?: string[] }]
export default function InfoPage({ eyebrow, title, intro, sections = [], children }) {
  return (
    <div className="pt-32 pb-24 mx-auto max-w-3xl px-6">
      <p className="font-mono text-sm text-signal mb-4">{eyebrow}</p>
      <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tightest mb-5">{title}</h1>
      {intro && <p className="text-slate-550 dark:text-slate-450 leading-relaxed mb-10">{intro}</p>}

      <div className="space-y-9">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-display font-semibold text-xl tracking-tightest mb-3">{s.title}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="text-sm text-slate-550 dark:text-slate-450 leading-relaxed mb-3">
                {p}
              </p>
            ))}
            {s.items && (
              <ul className="space-y-2.5">
                {s.items.map((t) => (
                  <li key={t} className="flex gap-3 text-sm text-slate-550 dark:text-slate-450 leading-relaxed">
                    <span className="mt-2 h-1 w-1 rounded-full bg-signal shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {children}
    </div>
  )
}

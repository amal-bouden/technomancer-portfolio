import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, langPath, type Lang } from "@/data/content";
import type { PillarId } from "@/data/portfolio";
import LangToggle from "@/components/LangToggle";

/* One page per project that has a case study: the long version a recruiter can read in two minutes. */

const withCaseFor = (lang: Lang) => getContent(lang).projects.filter((p) => p.caseStudy);
const pillarText: Record<PillarId, string> = { ai: "text-amethyst", security: "text-sage", creative: "text-amber" };

export function caseStudyParams() {
  return withCaseFor("en").map((p) => ({ id: p.id }));
}

export async function caseStudyMetadata(lang: Lang, params: Promise<{ id: string }>): Promise<Metadata> {
  const { id } = await params;
  const { profile } = getContent(lang);
  const p = withCaseFor(lang).find((x) => x.id === id);
  if (!p) return {};
  const path = `/projects/${p.id}`;
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: langPath(lang, path), languages: { en: path, fr: langPath("fr", path) } },
    openGraph: { title: `${p.title} | ${profile.name}`, description: p.summary, url: langPath(lang, path), locale: lang === "fr" ? "fr_FR" : "en_US" },
  };
}

function Block({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <section className="mt-10">
      <h2 className="font-mono text-xs uppercase tracking-widest text-muted">{title}</h2>
      <ul className="mt-3 space-y-2 leading-relaxed text-parchment">
        {items.map((it) => (
          <li key={it} className="flex gap-3">
            <span aria-hidden="true" className="mt-2.5 inline-block h-1.5 w-1.5 shrink-0 bg-amethyst" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function CaseStudy({ lang, params }: { lang: Lang; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pillarLabels, profile, ui } = getContent(lang);
  const withCase = withCaseFor(lang);
  const index = withCase.findIndex((x) => x.id === id);
  if (index < 0) notFound();
  const p = withCase[index];
  const cs = p.caseStudy!;
  const next = withCase[(index + 1) % withCase.length];
  const t = ui.caseStudy;
  const facts = (
    [
      [t.role, cs.role],
      [t.duration, cs.duration],
      [t.team, cs.team],
    ] as [string, string | undefined][]
  ).filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="min-h-svh bg-obsidian">
      <nav className="border-b border-border print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <a href={`${langPath(lang)}#projects`} className="font-mono text-sm text-muted hover:text-parchment">
            ◀ {t.back}
          </a>
          <span className="flex items-center gap-4">
            <LangToggle lang={lang} />
            <a href={langPath(lang)} className="font-game text-sm font-bold uppercase tracking-[0.12em] text-parchment [text-shadow:2px_2px_0_var(--accent-amethyst)]">
              {profile.name}
            </a>
          </span>
        </div>
      </nav>

      <main id="main" className="mx-auto max-w-3xl px-6 py-14">
        <article className="page-window">
          <div className="page-titlebar" aria-hidden="true">
            <span className="truncate">
              {p.id}
              {ui.world.files.project}
            </span>
            <span className="dots">
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="p-6 sm:p-10">
            <p className="flex justify-between font-mono text-[11px] uppercase tracking-widest">
              <span className={pillarText[p.pillar]}>{pillarLabels[p.pillar]}</span>
              <span className="text-muted">{p.year}</span>
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{p.title}</h1>
            <p className="mt-3 text-lg text-muted">{p.summary}</p>

            <dl className="mt-8 grid gap-4 border-y border-border py-5 sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[11px] uppercase tracking-widest text-muted">{k}</dt>
                  <dd className="mt-1 text-sm text-parchment">{v}</dd>
                </div>
              ))}
              <div className="sm:col-span-3">
                <dt className="font-mono text-[11px] uppercase tracking-widest text-muted">{t.stack}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {p.stack.map((s) => (
                    <span key={s} className="border border-border px-2 py-0.5 font-mono text-xs text-parchment">
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>

            <section className="mt-10">
              <h2 className="font-mono text-xs uppercase tracking-widest text-muted">{t.problem}</h2>
              <p className="mt-3 leading-relaxed text-parchment">{cs.problem}</p>
            </section>
            <Block title={t.approach} items={cs.approach} />
            <Block title={t.results} items={cs.results} />
            <Block title={t.learned} items={cs.learned} />

            <div className="mt-12 flex flex-wrap gap-3 border-t border-border pt-6 text-sm">
              {p.links.repo && (
                <a href={p.links.repo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center border border-amethyst bg-amethyst px-4 py-2 font-medium text-obsidian hover:bg-transparent hover:text-amethyst">
                  {ui.projectLinks.repo}
                </a>
              )}
              {p.links.demo && (
                <a href={p.links.demo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center border border-border px-4 py-2 font-medium text-parchment hover:border-amethyst">
                  {ui.projectLinks.demo}
                </a>
              )}
            </div>
          </div>
        </article>

        {next.id !== p.id && (
          <a href={langPath(lang, `/projects/${next.id}`)} className="mt-8 flex items-center justify-between border border-border px-5 py-4 text-parchment hover:border-amethyst print:hidden">
            <span className="font-mono text-xs uppercase tracking-widest text-muted">{t.next}</span>
            <span>{next.title} ▶</span>
          </a>
        )}
      </main>
    </div>
  );
}

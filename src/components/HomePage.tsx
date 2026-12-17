import PixelBand from "@/components/PixelBand";
import ArchiveOverlay from "@/components/ArchiveOverlay";
import GhostText from "@/components/GhostText";
import PortalDivider from "@/components/PortalDivider";
import CommandPalette from "@/components/CommandPalette";
import HeroDiorama from "@/components/HeroDiorama";
import ThemeToggle from "@/components/ThemeToggle";
import CopyEmail from "@/components/CopyEmail";
import PrintButton from "@/components/PrintButton";
import ProjectFilter from "@/components/ProjectFilter";
import NavLinks from "@/components/NavLinks";
import LangToggle from "@/components/LangToggle";
import { ContentProvider } from "@/data/ContentContext";
import { getContent, langPath, type Lang } from "@/data/content";
import { hasLinkedIn, type PillarId, type SectionCopy } from "@/data/portfolio";

const pillarText: Record<PillarId, string> = {
  ai: "text-amethyst",
  security: "text-sage",
  creative: "text-amber",
};

const kindDot = { education: "bg-amethyst", experience: "bg-sage", community: "bg-amber" } as const;
const kindText = { education: "text-amethyst", experience: "text-sage", community: "text-amber" } as const;

const btnPrimary =
  "inline-flex items-center border border-amethyst bg-amethyst px-4 py-2 text-sm font-medium text-obsidian transition-colors hover:bg-transparent hover:text-amethyst";
const btnSecondary =
  "inline-flex items-center border border-border px-4 py-2 text-sm font-medium text-parchment transition-colors hover:border-amethyst";

/** Window title bar for Quick view cards: a file name and three decorative boxes. */
function TitleBar({ name }: { name: string }) {
  return (
    <div className="page-titlebar" aria-hidden="true">
      <span className="truncate">{name}</span>
      <span className="dots">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

function SectionHeader({ copy, id }: { copy: SectionCopy; id: string }) {
  return (
    <div className="mb-10 max-w-2xl break-after-avoid print:mb-4">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">{copy.eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        <GhostText>{copy.title}</GhostText>
      </h2>
      <p className="mt-3 text-muted">{copy.intro}</p>
    </div>
  );
}

export default function HomePage({ lang }: { lang: Lang }) {
  const c = getContent(lang);
  const { about, archive, commands, credentials, diorama, pillarLabels, pillars, profile, projects, sections, site, testimonials, timeline, ui, writing } = c;
  const { links } = profile;

  // Structured profile data so search engines understand who this page is about.
  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    description: profile.summary,
    url: lang === "fr" ? `${site.url}/fr` : site.url,
    email: `mailto:${links.email}`,
    sameAs: hasLinkedIn ? [links.github, links.linkedin] : [links.github],
    alumniOf: "École Nationale d'Ingénieurs de Sousse (ENISO)",
    knowsAbout: pillars.flatMap((p) => p.groups.flatMap((g) => g.items)),
  };

  return (
    <ContentProvider lang={lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd).replace(/</g, "\\u003c") }} />
      <ArchiveOverlay />
      <div className="world-content">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-3 focus:py-2"
      >
        {ui.skipToContent}
      </a>

      {/* Nav */}
      <nav className="sticky top-0 z-40 bg-obsidian print:hidden">
        <PixelBand variant="sky" className="absolute inset-0" />
        <div className="relative mx-auto flex max-w-content items-center justify-between gap-4 px-6 py-4">
          <a href="#top" className="font-game text-lg font-bold uppercase tracking-[0.12em] text-parchment [text-shadow:2px_2px_0_var(--accent-amethyst)] sm:text-xl">
            {profile.name}
          </a>
          <ul className="flex items-center gap-5 text-sm text-muted">
            <NavLinks
              backToTop={ui.backToTop}
              links={[
                { id: "projects", label: ui.nav.projects, className: "hidden sm:block" },
                { id: "journey", label: ui.nav.journey, className: "hidden md:block" },
                { id: "skills", label: ui.nav.skills, className: "hidden sm:block" },
                { id: "contact", label: ui.nav.contact },
              ]}
            />
            <li>
              <LangToggle lang={lang} />
            </li>
            <li>
              <ThemeToggle labels={ui.theme} />
            </li>
            <li>
              <CommandPalette commands={commands} labels={ui.palette} />
            </li>
          </ul>
        </div>
      </nav>

      <main id="main">
        {/* Hero: recruiter info first, diorama second */}
        <section id="top" aria-labelledby="hero-title" className="world-hero">
          <div className="mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-content items-center px-4 py-12 sm:px-6">
            <div className="world-panel page-window max-w-xl bg-obsidian/95">
              <TitleBar name={ui.world.files.hero} />
              <div className="p-6 sm:p-8">
              <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 border-amethyst pl-3 font-mono print:hidden text-[11px] uppercase tracking-[0.2em] text-muted">
                <span aria-hidden="true" className="archive-signal inline-block h-1.5 w-1.5 bg-amethyst" />
                {archive.banner.map((item, i, all) => (
                  <span key={item}>
                    {item}
                    {i < all.length - 1 && <span aria-hidden="true" className="ml-3">·</span>}
                  </span>
                ))}
              </p>
              <p className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-widest text-sage">
                {[profile.role, ...profile.focus].map((item, i, all) => (
                  <span key={item}>
                    {item}
                    {i < all.length - 1 && <span aria-hidden="true" className="ml-3 text-muted">·</span>}
                  </span>
                ))}
              </p>
              <h1 id="hero-title" className="mt-4 font-game text-4xl font-bold uppercase tracking-[0.12em] text-parchment [text-shadow:3px_3px_0_var(--accent-amethyst)] sm:text-5xl">
                {profile.name}
              </h1>
              <p className="mt-4 text-xl text-parchment">{profile.headline}</p>
              <p className="mt-4 max-w-xl leading-relaxed text-muted">{profile.summary}</p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a href={links.cv} className={`${btnPrimary} print:hidden`} download>
                  {ui.cta.cv}
                </a>
                <a href={links.github} className={btnSecondary} target="_blank" rel="noopener noreferrer">
                  {ui.cta.github}
                </a>
                {hasLinkedIn && (
                  <a href={links.linkedin} className={btnSecondary} target="_blank" rel="noopener noreferrer">
                    {ui.cta.linkedin}
                  </a>
                )}
              </div>

              <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-mono text-xs text-muted">
                <div className="flex items-center gap-2">
                  <dt className="sr-only">{ui.a11y.availability}</dt>
                  <span aria-hidden="true" className="inline-block h-2 w-2 bg-sage" />
                  <dd>{profile.availability}</dd>
                </div>
                <div>
                  <dt className="sr-only">{ui.a11y.location}</dt>
                  <dd>{profile.location}</dd>
                </div>
              </dl>

              <div className="mt-8 border-t border-border pt-5 print:hidden">
                <HeroDiorama config={diorama} />
              </div>
              </div>
            </div>

          </div>
        </section>

        {/* About: now, learning, languages */}
        <section aria-labelledby="about-title" id="about" className="scroll-mt-16 bg-obsidian/95">
          <div className="mx-auto max-w-content px-6 py-16">
            <h2 id="about-title" className="sr-only">{ui.about.title}</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {(
                [
                  [ui.about.now, about.now, "now.txt"],
                  [ui.about.learning, about.learning, "learning.log"],
                ] as const
              ).map(([title, items, file]) => (
                <div key={title} className="page-window">
                  <TitleBar name={file} />
                  <div className="p-5">
                    <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted">{title}</h3>
                    <ul className="mt-3 space-y-1.5 text-sm text-parchment">
                      {items.map((it) => (
                        <li key={it} className="flex gap-2">
                          <span aria-hidden="true" className="text-amethyst">▸</span>
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
              <div className="page-window">
                <TitleBar name="languages.cfg" />
                <div className="p-5">
                  <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted">{ui.about.languages}</h3>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    {about.languages.map((l) => (
                      <div key={l.name} className="flex justify-between gap-4 border-b border-border pb-1.5 last:border-0">
                        <dt className="text-parchment">{l.name}</dt>
                        <dd className="font-mono text-xs text-muted">{l.level}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        <PortalDivider />

        {/* Featured projects */}
        <section aria-labelledby="projects-title" id="projects" className="scroll-mt-16 bg-obsidian/95">
          <div className="mx-auto max-w-content px-6 py-20">
            <SectionHeader copy={sections.projects} id="projects-title" />
            <ProjectFilter
              gridId="project-grid"
              label={ui.filter.label}
              options={[{ id: "all", label: ui.filter.all }, ...(["security", "ai", "creative"] as const).map((id) => ({ id, label: pillarLabels[id] }))]}
            />
            <ul id="project-grid" data-filter="all" className="project-grid grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <li key={p.id} data-pillar={p.pillar} className="page-window flex flex-col">
                  <TitleBar name={`${p.id}${ui.world.files.project}`} />
                  <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest">
                    <span className={pillarText[p.pillar]}>{pillarLabels[p.pillar]}</span>
                    <span className="text-muted">{p.year}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{p.summary}</p>
                  <ul className="mt-4 space-y-1.5 text-sm text-parchment">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex gap-2">
                        <span aria-hidden="true" className="text-muted">-</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={ui.a11y.stack}>
                    {p.stack.map((s) => (
                      <li key={s} className="border border-border px-2 py-0.5 font-mono text-[11px] text-muted">
                        {s}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex gap-4 pt-5 text-sm">
                    {p.links.repo && (
                      <a href={p.links.repo} className="text-parchment underline decoration-border underline-offset-4 hover:decoration-amethyst" target="_blank" rel="noopener noreferrer">
                        {ui.projectLinks.repo}
                      </a>
                    )}
                    {p.links.demo && (
                      <a href={p.links.demo} className="text-parchment underline decoration-border underline-offset-4 hover:decoration-amethyst" target="_blank" rel="noopener noreferrer">
                        {ui.projectLinks.demo}
                      </a>
                    )}
                    {(p.caseStudy || p.links.caseStudy) && (
                      <a href={p.caseStudy ? langPath(lang, `/projects/${p.id}`) : p.links.caseStudy} className="font-medium text-amethyst underline decoration-amethyst underline-offset-4 hover:text-parchment">
                        {ui.projectLinks.caseStudy}
                        <span className="sr-only">: {p.title}</span> ▶
                      </a>
                    )}
                  </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <PortalDivider />

        {/* Experience, education and credentials */}
        <section aria-labelledby="journey-title" id="journey" className="scroll-mt-16 bg-obsidian/95">
          <div className="mx-auto max-w-content px-6 py-20">
            <SectionHeader copy={sections.journey} id="journey-title" />
            <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
              <div className="page-window">
                <TitleBar name={ui.world.files.journey} />
                <ol className="relative space-y-8 p-6 before:absolute before:bottom-8 before:left-[29px] before:top-8 before:w-0.5 before:bg-border">
                  {timeline.map((t) => (
                    <li key={t.id} className="relative pl-8">
                      <span aria-hidden="true" className={`absolute left-0 top-1.5 h-2.5 w-2.5 ${kindDot[t.kind]}`} />
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-widest">
                        <span className={kindText[t.kind]}>{ui.journey.kinds[t.kind]}</span>
                        <span className="text-muted">
                          {t.start && (
                            <>
                              {t.start}
                              {t.end !== t.start && <> – {t.end ?? ui.journey.present}</>}
                            </>
                          )}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-semibold">{t.title}</h3>
                      <p className="text-sm text-muted">
                        {t.org}
                        {t.place && <> · {t.place}</>}
                      </p>
                      <ul className="mt-2 space-y-1 text-sm text-parchment">
                        {t.points.map((pt) => (
                          <li key={pt} className="flex gap-2">
                            <span aria-hidden="true" className="text-muted">-</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="page-window self-start">
                <TitleBar name={ui.world.files.credentials} />
                <div className="p-6">
                  <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted">{ui.journey.credentials}</h3>
                  <ul className="mt-4 space-y-3">
                    {credentials.map((c) => (
                      <li key={c.id} className="flex items-start justify-between gap-3 border border-border bg-obsidian p-3">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-widest text-amber">{ui.journey.credentialKinds[c.kind]}</p>
                          <p className="mt-1 text-sm font-medium text-parchment">{c.title}</p>
                          <p className="text-xs text-muted">
                            {c.issuer}
                            {c.year && <> · {c.year}</>}
                          </p>
                        </div>
                        {c.url && (
                          <a href={c.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-parchment underline decoration-border underline-offset-4 hover:decoration-amethyst">
                            {ui.journey.verify}
                            <span className="sr-only"> {c.title}</span>
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <PortalDivider />

        {/* Technical pillars */}
        <section aria-labelledby="skills-title" id="skills" className="scroll-mt-16 bg-obsidian/95">
          <div className="mx-auto max-w-content px-6 py-20">
            <SectionHeader copy={sections.pillars} id="skills-title" />
            <div className="grid gap-6 md:grid-cols-3">
              {pillars.map((pillar) => (
                <article key={pillar.id} className="page-window">
                  <TitleBar name={`${pillar.id}${ui.world.files.pillar}`} />
                  <div className="p-6">
                  <p className={`font-mono text-[11px] uppercase tracking-widest ${pillarText[pillar.id]}`}>
                    {pillarLabels[pillar.id]}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold">{pillar.title}</h3>
                  <p className="mt-1 text-sm text-muted">{pillar.blurb}</p>
                  <dl className="mt-5 space-y-4">
                    {pillar.groups.map((g) => (
                      <div key={g.label}>
                        <dt className="font-mono text-[11px] uppercase tracking-widest text-muted">{g.label}</dt>
                        <dd className="mt-1.5 flex flex-wrap gap-1.5">
                          {g.items.map((item) => (
                            <span key={item} className="border border-border bg-obsidian px-2 py-0.5 font-mono text-xs text-parchment">
                              {item}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        {writing.length > 0 && (
          <>
            <PortalDivider />
            <section aria-labelledby="writing-title" id="writing" className="scroll-mt-16 bg-obsidian/95">
              <div className="mx-auto max-w-content px-6 py-20">
                <SectionHeader copy={ui.writing} id="writing-title" />
                <ul className="grid gap-6 md:grid-cols-2">
                  {writing.map((w) => (
                    <li key={w.id} className="page-window">
                      <TitleBar name={`${w.id}.md`} />
                      <div className="p-6">
                        <p className="flex justify-between font-mono text-[11px] uppercase tracking-widest text-muted">
                          <span className="text-sage">{w.kind}</span>
                          <span>{w.date}</span>
                        </p>
                        <h3 className="mt-2 text-lg font-semibold">{w.title}</h3>
                        <p className="mt-2 text-sm text-muted">{w.blurb}</p>
                        <a href={w.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-parchment underline decoration-border underline-offset-4 hover:decoration-amethyst">
                          {ui.writing.read}
                          <span className="sr-only">: {w.title}</span>
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        )}

        {testimonials.length > 0 && (
          <>
            <PortalDivider />
            <section aria-labelledby="testimonials-title" id="testimonials" className="scroll-mt-16 bg-obsidian/95">
              <div className="mx-auto max-w-content px-6 py-20">
                <SectionHeader copy={ui.testimonials} id="testimonials-title" />
                <ul className="grid gap-6 md:grid-cols-2">
                  {testimonials.map((q) => (
                    <li key={q.id} className="page-window">
                      <figure className="p-6">
                        <blockquote className="leading-relaxed text-parchment">“{q.quote}”</blockquote>
                        <figcaption className="mt-4 font-mono text-xs text-muted">
                          {q.url ? (
                            <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-parchment underline decoration-border underline-offset-4">
                              {q.name}
                            </a>
                          ) : (
                            <span className="text-parchment">{q.name}</span>
                          )}
                          {" · "}
                          {q.role}
                        </figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        )}
      </main>

      <PortalDivider />

      {/* Contact footer */}
      <footer id="contact" aria-labelledby="contact-title" className="scroll-mt-16 bg-obsidian/95">
        <div className="mx-auto max-w-content px-6 py-20">
          <SectionHeader copy={sections.contact} id="contact-title" />
          <div className="page-window inline-block max-w-full">
          <TitleBar name={ui.world.files.contact} />
          <div className="flex flex-wrap gap-3 p-5">
            <a href={`mailto:${links.email}`} className={btnPrimary}>
              {links.email}
            </a>
            <CopyEmail email={links.email} labels={ui.contactBox} className={`${btnSecondary} print:hidden`} />
            <a href={links.github} className={btnSecondary} target="_blank" rel="noopener noreferrer">
              {ui.cta.github}
            </a>
            {hasLinkedIn && (
              <a href={links.linkedin} className={btnSecondary} target="_blank" rel="noopener noreferrer">
                {ui.cta.linkedin}
              </a>
            )}
            <a href={links.cv} className={`${btnSecondary} print:hidden`} download>
              {ui.cta.cvShort}
            </a>
            <PrintButton label={ui.contactBox.print} className={`${btnSecondary} print:hidden`} />
          </div>
          <p className="flex items-center gap-2 border-t border-border px-5 py-3 font-mono text-xs text-muted">
            <span aria-hidden="true" className="inline-block h-2 w-2 bg-sage" />
            {profile.availability} · {ui.contactBox.reply}
          </p>
          </div>
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 pt-6 font-mono text-xs text-muted">
            <span>
              © {new Date().getFullYear()} {profile.name}
              <span className="ml-3">{archive.footer}</span>
            </span>
          </div>
        </div>
        <PixelBand variant="ground" className="h-[140px] w-full sm:h-[200px] print:hidden" />
      </footer>
      </div>
    </ContentProvider>
  );
}

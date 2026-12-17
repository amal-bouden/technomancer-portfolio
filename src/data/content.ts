import * as en from "./portfolio";
import { fr } from "./portfolio.fr";

export type Lang = "en" | "fr";
export const LANGS: readonly Lang[] = ["en", "fr"];

/** Everything a page needs, in one language. */
export const enContent = {
  profile: en.profile,
  sections: en.sections,
  site: en.site,
  timeline: en.timeline,
  credentials: en.credentials,
  about: en.about,
  writing: en.writing,
  testimonials: en.testimonials,
  pillarLabels: en.pillarLabels,
  projects: en.projects,
  pillars: en.pillars,
  diorama: en.diorama,
  commands: en.commands,
  archive: en.archive,
  ui: en.ui,
};
export type Content = typeof enContent;

type Plain = Record<string, unknown>;
const isObj = (v: unknown): v is Plain => typeof v === "object" && v !== null && !Array.isArray(v);

/** Lays translated text over the English content. Arrays of objects with ids are matched by id. */
function merge(base: unknown, over: unknown): unknown {
  if (over === undefined) return base;
  if (Array.isArray(base) && Array.isArray(over)) {
    if (base.every((b) => isObj(b) && "id" in b)) {
      return base.map((b) => {
        const o = (over as Plain[]).find((x) => isObj(x) && x.id === (b as Plain).id);
        return o ? merge(b, o) : b;
      });
    }
    return over;
  }
  if (isObj(base) && isObj(over)) {
    const out: Plain = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return over;
}

const frContent = merge(enContent, fr) as Content;

export function getContent(lang: Lang): Content {
  return lang === "fr" ? frContent : enContent;
}

/** The same page in the other language. */
export function langPath(lang: Lang, path = "/"): string {
  const clean = path.startsWith("/fr") ? path.slice(3) || "/" : path;
  return lang === "fr" ? (clean === "/" ? "/fr" : `/fr${clean}`) : clean;
}

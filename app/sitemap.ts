import type { MetadataRoute } from "next";
import { projects, site } from "@/data/portfolio";

/** Every page in English and French, each pointing at its other-language twin. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...projects.filter((p) => p.caseStudy).map((p) => `/projects/${p.id}`)];
  return paths.flatMap((path) => {
    const en = `${site.url}${path}`;
    const fr = `${site.url}/fr${path}`;
    const languages = { en, fr };
    return [
      { url: en, changeFrequency: "monthly" as const, priority: path ? 0.7 : 1, alternates: { languages } },
      { url: fr, changeFrequency: "monthly" as const, priority: path ? 0.6 : 0.9, alternates: { languages } },
    ];
  });
}

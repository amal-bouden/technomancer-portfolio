"use client";

import { usePathname } from "next/navigation";
import { langPath, type Lang } from "@/data/content";

const LABELS: Record<Lang, { short: string; name: string }> = {
  en: { short: "EN", name: "English" },
  fr: { short: "FR", name: "Français" },
};

/**
 * EN / FR switch: a link to the same page in the other language. It keeps the section you
 * are on (#hash). A full page load, so the game boots cleanly in the new language.
 */
export default function LangToggle({ lang, className = "" }: { lang: Lang; className?: string }) {
  const pathname = usePathname() || "/";
  const other: Lang = lang === "en" ? "fr" : "en";
  return (
    <span className={`inline-flex items-center border border-border font-mono text-xs ${className}`}>
      {(["en", "fr"] as const).map((l) =>
        l === lang ? (
          <span key={l} aria-current="true" className="bg-amethyst px-1.5 py-0.5 text-obsidian">
            {LABELS[l].short}
          </span>
        ) : (
          <a
            key={l}
            href={langPath(other, pathname)}
            hrefLang={l}
            lang={l}
            aria-label={LABELS[l].name}
            onClick={(e) => {
              e.preventDefault();
              window.location.href = langPath(other, pathname) + window.location.hash;
            }}
            className="px-1.5 py-0.5 text-muted hover:text-parchment"
          >
            {LABELS[l].short}
          </a>
        ),
      )}
    </span>
  );
}

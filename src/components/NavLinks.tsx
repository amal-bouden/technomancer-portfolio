"use client";

import { useEffect, useState } from "react";

/** Section links that light up for the section on screen, plus a back-to-top button. */
export default function NavLinks({
  links,
  backToTop,
}: {
  links: readonly { id: string; label: string; className?: string }[];
  backToTop: string;
}) {
  const [current, setCurrent] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const els = links.map((l) => document.getElementById(l.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const onScroll = () => setShowTop(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [links]);

  return (
    <>
      {links.map((l) => (
        <li key={l.id} className={l.className}>
          <a
            href={`#${l.id}`}
            aria-current={current === l.id ? "location" : undefined}
            className="hover:text-parchment aria-[current]:text-parchment aria-[current]:underline aria-[current]:decoration-amethyst aria-[current]:decoration-2 aria-[current]:underline-offset-8"
          >
            {l.label}
          </a>
        </li>
      ))}
      {showTop && (
        <li className="fixed bottom-5 right-5 z-40 print:hidden">
          <a href="#top" aria-label={backToTop} title={backToTop} className="game-btn h-10 w-10 text-base">
            ▲
          </a>
        </li>
      )}
    </>
  );
}

import Link from "next/link";
import { ui } from "@/data/portfolio";

/* Themed 404: a lost door in the dream-archive, with a way back. */
export default function NotFound() {
  const t = ui.notFound;
  return (
    <main className="flex min-h-svh items-center justify-center bg-obsidian p-6">
      <div className="game-window w-full max-w-md">
        <div className="game-titlebar text-xs">
          <span>{t.code}</span>
        </div>
        <div className="p-6 font-game text-parchment">
          <p className="text-5xl font-bold text-amber [text-shadow:3px_3px_0_#0e1113]" aria-hidden="true">
            404
          </p>
          <h1 className="mt-4 text-xl leading-snug">{t.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t.body}</p>
          <Link href="/" className="game-btn mt-6 px-4 py-2 text-xs uppercase tracking-widest">
            ◀ {t.home}
          </Link>
        </div>
      </div>
    </main>
  );
}

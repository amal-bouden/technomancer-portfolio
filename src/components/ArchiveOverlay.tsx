/**
 * Dream-archive atmosphere: a whisper of film grain and a soft vignette
 * laid over the whole page. Purely decorative: no pointer events, hidden from
 * assistive tech, and still under prefers-reduced-motion.
 */
export default function ArchiveOverlay() {
  return (
    <div aria-hidden="true" className="archive-overlay">
      <div className="archive-grain" />
      <div className="archive-vignette" />
    </div>
  );
}

/**
 * Text with a faint "other timeline" double that drifts out of sync.
 * The double is a CSS pseudo-element with empty alt text, so assistive tech
 * reads the text once.
 */
export default function GhostText({ children }: { children: string }) {
  return (
    <span className="ghost-text" data-echo={children}>
      {children}
    </span>
  );
}

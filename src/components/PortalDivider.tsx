/** Section divider: a thin seam of light with a small pixel rift at its centre. */
export default function PortalDivider() {
  return (
    <div aria-hidden="true" className="portal-divider">
      <span className="portal-divider__rift" />
    </div>
  );
}

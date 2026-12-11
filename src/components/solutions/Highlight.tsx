/** Yellow highlighter block behind part of a heading (Figma "Highlight", px 6). */
export function Highlight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`bg-accent-yellow box-decoration-clone px-1.5 text-deep-purple ${className}`}>{children}</span>
  );
}

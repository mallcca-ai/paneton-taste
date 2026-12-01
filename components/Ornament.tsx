export default function Ornament({ className = "" }: { className?: string }) {
  return (
    <span className={`ornament ${className}`} aria-hidden="true">
      ✦ ❦ ✦
    </span>
  );
}

import Link from "next/link";

type PageBackLinkProps = {
  href?: string;
  label?: string;
  className?: string;
};

export default function PageBackLink({
  href = "/",
  label = "Back",
  className = "",
}: PageBackLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center text-xs uppercase tracking-[0.2em] text-[#858581] transition hover:text-[#353A3D] ${className}`}
    >
      ← {label}
    </Link>
  );
}
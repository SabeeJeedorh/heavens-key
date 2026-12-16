import Link from "next/link";

type FavoritesToolbarButtonProps = {
  count: number;
  href?: string;
  onClick?: () => void;
};

const buttonClassName =
  "relative inline-flex h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-[#E7D3B0] bg-white text-[#A58D70] shadow-sm transition hover:border-[#A58D70] hover:bg-[#FAF9F6] hover:text-[#353A3D]";

export default function FavoritesToolbarButton({
  count,
  href,
  onClick,
}: FavoritesToolbarButtonProps) {
  const label =
    count > 0 ? `View favourites, ${count} saved` : "View favourites";

  const content = (
    <>
      <span className="text-xl leading-none" aria-hidden="true">
        ♥
      </span>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A58D70] px-1 text-[10px] font-semibold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={buttonClassName} aria-label={label}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={buttonClassName}
      aria-label={label}
    >
      {content}
    </button>
  );
}
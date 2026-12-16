"use client";

import Link from "next/link";
import { usePropertyFavorites } from "@/hooks/usePropertyFavorites";

type ViewFavouritesLinkProps = {
  className?: string;
};

export default function ViewFavouritesLink({ className = "" }: ViewFavouritesLinkProps) {
  const { favorites, ready } = usePropertyFavorites();
  const count = favorites.length;

  return (
    <Link
      href="/Properties/favorites"
      className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#A58D70] transition hover:text-[#353A3D] ${className}`}
    >
      View favourites
      {ready && count > 0 ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A58D70] px-1.5 text-[10px] font-semibold normal-case tracking-normal text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
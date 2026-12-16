"use client";

import { usePathname } from "next/navigation";
import FavoritesToolbarButton from "@/components/FavoritesToolbarButton";
import { usePropertyFavorites } from "@/hooks/usePropertyFavorites";

export default function GlobalFavorites() {
  const pathname = usePathname();
  const { favorites, openFavoritesSheet, ready } = usePropertyFavorites();
  const count = ready ? favorites.length : 0;

  if (pathname?.startsWith("/Properties")) {
    return null;
  }

  if (!ready) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-6 right-4 z-[55] sm:bottom-8 sm:right-6">
      <div className="pointer-events-auto">
        <FavoritesToolbarButton
          count={count}
          onClick={openFavoritesSheet}
        />
      </div>
    </div>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import FavoritesHalfSheet from "@/components/FavoritesHalfSheet";
import { usePropertyFavorites } from "@/hooks/usePropertyFavorites";
import { formatKobo } from "@/lib/api/listings";
import { loadFavoriteProperties } from "@/lib/load-favorite-properties";
import type { Property } from "@/lib/property-mapper";

export default function FavoritesSheetHost() {
  const {
    favorites,
    favoriteIds,
    favoritesSheetOpen,
    closeFavoritesSheet,
    toggleFavorite,
  } = usePropertyFavorites();
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);

  const sortedIds = useMemo(
    () => [...favorites].sort((a, b) => b.addedAt - a.addedAt).map((f) => f.id),
    [favorites]
  );

  useEffect(() => {
    if (!favoritesSheetOpen) return;
    if (sortedIds.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    loadFavoriteProperties(sortedIds, controller.signal)
      .then((properties) => {
        if (!controller.signal.aborted) setItems(properties);
      })
      .catch(() => {
        if (!controller.signal.aborted) setItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [favoritesSheetOpen, sortedIds.join(",")]);

  const visibleItems = useMemo(
    () => items.filter((property) => favoriteIds.has(property.id)),
    [items, favoriteIds]
  );

  function formatPrice(property: Property) {
    const base =
      property.priceFormatted || formatKobo(property.priceNGN * 100, "NGN");
    return `${property.priceIsFrom ? "From " : ""}${base}`;
  }

  return (
    <FavoritesHalfSheet
      open={favoritesSheetOpen}
      onClose={closeFavoritesSheet}
      items={visibleItems}
      totalCount={favorites.length}
      formatPrice={formatPrice}
      loading={loading}
      onRemoveFavorite={toggleFavorite}
    />
  );
}
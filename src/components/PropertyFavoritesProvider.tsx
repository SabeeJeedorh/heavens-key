"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getPropertyFavoritesServerSnapshot,
  getPropertyFavoritesSnapshot,
  notifyPropertyFavoritesChange,
  readPropertyFavorites,
  subscribePropertyFavorites,
  writePropertyFavorites,
  type SavedFavorite,
} from "@/lib/property-favorites";

type PropertyFavoritesContextValue = {
  favorites: SavedFavorite[];
  favoriteIds: Set<string>;
  toggleFavorite: (id: string) => void;
  clearAllFavorites: () => void;
  ready: boolean;
  favoritesSheetOpen: boolean;
  openFavoritesSheet: () => void;
  closeFavoritesSheet: () => void;
};

const PropertyFavoritesContext =
  createContext<PropertyFavoritesContextValue | null>(null);

export function PropertyFavoritesProvider({ children }: { children: ReactNode }) {
  const favorites = useSyncExternalStore(
    subscribePropertyFavorites,
    getPropertyFavoritesSnapshot,
    getPropertyFavoritesServerSnapshot
  );

  const [ready, setReady] = useState(false);
  const [favoritesSheetOpen, setFavoritesSheetOpen] = useState(false);

  const openFavoritesSheet = useCallback(() => setFavoritesSheetOpen(true), []);
  const closeFavoritesSheet = useCallback(() => setFavoritesSheetOpen(false), []);

  useEffect(() => {
    setReady(true);
  }, []);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((favorite) => favorite.id)),
    [favorites]
  );

  const toggleFavorite = useCallback((id: string) => {
    const current = readPropertyFavorites();
    const next = current.some((favorite) => favorite.id === id)
      ? current.filter((favorite) => favorite.id !== id)
      : [{ id, addedAt: Date.now() }, ...current];
    writePropertyFavorites(next);
    notifyPropertyFavoritesChange();
  }, []);

  const clearAllFavorites = useCallback(() => {
    writePropertyFavorites([]);
    notifyPropertyFavoritesChange();
  }, []);

  const value = useMemo(
    () => ({
      favorites,
      favoriteIds,
      toggleFavorite,
      clearAllFavorites,
      ready,
      favoritesSheetOpen,
      openFavoritesSheet,
      closeFavoritesSheet,
    }),
    [
      favorites,
      favoriteIds,
      toggleFavorite,
      clearAllFavorites,
      ready,
      favoritesSheetOpen,
      openFavoritesSheet,
      closeFavoritesSheet,
    ]
  );

  return (
    <PropertyFavoritesContext.Provider value={value}>
      {children}
    </PropertyFavoritesContext.Provider>
  );
}

export function usePropertyFavorites() {
  const context = useContext(PropertyFavoritesContext);
  if (!context) {
    throw new Error(
      "usePropertyFavorites must be used within PropertyFavoritesProvider"
    );
  }
  return context;
}
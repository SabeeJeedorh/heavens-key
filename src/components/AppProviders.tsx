"use client";

import { Suspense, type ReactNode } from "react";
import FavoritesSheetHost from "@/components/FavoritesSheetHost";
import GlobalFavorites from "@/components/GlobalFavorites";
import { PropertyFavoritesProvider } from "@/components/PropertyFavoritesProvider";

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <PropertyFavoritesProvider>
      {children}
      <FavoritesSheetHost />
      <Suspense fallback={null}>
        <GlobalFavorites />
      </Suspense>
    </PropertyFavoritesProvider>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AddFavoritesBrowse from "@/components/AddFavoritesBrowse";
import PageBackLink from "@/components/PageBackLink";
import { usePropertyFavorites } from "@/hooks/usePropertyFavorites";
import { formatKobo } from "@/lib/api/listings";
import { loadFavoriteProperties } from "@/lib/load-favorite-properties";
import type { Property } from "@/lib/property-mapper";

type Currency = "NGN" | "USD";

export default function PropertyFavoritesPage() {
  const { favorites, toggleFavorite, clearAllFavorites, ready } =
    usePropertyFavorites();
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const sortedIds = useMemo(
    () => [...favorites].sort((a, b) => b.addedAt - a.addedAt).map((f) => f.id),
    [favorites]
  );

  const missingCount = Math.max(0, sortedIds.length - savedProperties.length);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();

    setLoading(true);
    loadFavoriteProperties(sortedIds, controller.signal)
      .then((properties) => {
        if (!controller.signal.aborted) setSavedProperties(properties);
      })
      .catch((error) => {
        if ((error as Error).name === "AbortError") return;
        if (!controller.signal.aborted) setSavedProperties([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [ready, sortedIds.join(",")]);

  const formatPrice = (property: Property) => {
    const base =
      currency === "NGN" && property.priceFormatted
        ? property.priceFormatted
        : formatKobo(property.priceNGN * 100, currency);
    return `${property.priceIsFrom ? "From " : ""}${base}`;
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] pb-20 text-[#353A3D]">
      <div className="border-b border-[#E7E6E2] bg-white px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <PageBackLink href="/Properties" label="Back to Properties" />
          <div className="flex items-center gap-1 rounded-full border border-[#E7D3B0] bg-white p-0.5">
            {(["NGN", "USD"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCurrency(item)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                  currency === item
                    ? "bg-[#353A3D] text-white"
                    : "text-[#858581] hover:text-[#353A3D]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="px-6 py-12 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[#A58D70]">
                Your collection
              </p>
              <h1 className="mt-4 font-serif text-4xl md:text-5xl">
                Saved <span className="italic text-[#A58D70]">favorites</span>
              </h1>
            </div>
            {ready && favorites.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Remove all saved favourites? This cannot be undone."
                    )
                  ) {
                    clearAllFavorites();
                  }
                }}
                className="shrink-0 border border-[#E7E6E2] bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#858581] transition hover:border-[#A58D70] hover:text-[#A58D70]"
              >
                Clear all
              </button>
            ) : null}
          </div>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#858581]">
            All properties you have saved in one place. Newest appear first.
            {ready && favorites.length > 0 ? (
              <>
                {" "}
                <a href="#add-favorites" className="text-[#A58D70] underline underline-offset-2">
                  Add more below
                </a>
                .
              </>
            ) : null}
          </p>

          {loading && sortedIds.length > 0 ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-32 animate-pulse bg-[#E7E6E2]" />
              ))}
            </div>
          ) : sortedIds.length === 0 ? (
            <div className="mt-10 border border-dashed border-[#E7D3B0] bg-white px-6 py-14 text-center">
              <p className="font-serif text-3xl">Your list is empty.</p>
              <p className="mt-3 text-sm text-[#858581]">
                Browse properties and tap the heart to save them here.
              </p>
              <a
                href="#add-favorites"
                className="mt-8 inline-block bg-[#353A3D] px-7 py-3 text-xs uppercase tracking-widest text-white hover:bg-[#A58D70]"
              >
                Add favourites
              </a>
            </div>
          ) : (
            <>
              {missingCount > 0 && savedProperties.length < sortedIds.length && (
                <p className="mt-6 text-xs text-[#858581]">
                  Some saved listings could not be loaded. They may have been removed.
                </p>
              )}
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedProperties.map((property) => (
                  <article
                    key={property.id}
                    className="flex min-w-0 gap-4 border border-[#A58D70]/40 bg-white p-4"
                  >
                    <Link href={`/Properties/${property.id}`} className="shrink-0">
                      {property.image ? (
                        <img
                          src={property.image}
                          alt=""
                          className="h-28 w-28 object-cover"
                        />
                      ) : (
                        <div className="flex h-28 w-28 items-center justify-center bg-[#EAE8E2] text-[10px] uppercase tracking-wider text-[#858581]">
                          No image
                        </div>
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#A58D70]">
                        {property.type}
                      </p>
                      <Link href={`/Properties/${property.id}`}>
                        <h2 className="mt-2 font-serif text-xl leading-snug hover:text-[#A58D70]">
                          {property.title}
                        </h2>
                      </Link>
                      <p className="mt-1 text-xs text-[#858581]">{property.location}</p>
                      <p className="mt-3 font-serif text-lg">{formatPrice(property)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href="#add-favorites"
                          className="inline-flex flex-1 min-w-[7rem] items-center justify-center border border-[#E7D3B0] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#353A3D] transition hover:border-[#A58D70] hover:text-[#A58D70]"
                        >
                          Add favourite
                        </a>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(property.id)}
                          className="inline-flex flex-1 min-w-[7rem] items-center justify-center border border-[#E7E6E2] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#858581] transition hover:border-[#A58D70] hover:text-[#A58D70]"
                        >
                          Remove favourite
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <AddFavoritesBrowse formatPrice={formatPrice} />
        </div>
      </section>
    </main>
  );
}
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePropertyFavorites } from "@/hooks/usePropertyFavorites";
import { fetchListings } from "@/lib/api/listings";
import { listingToProperty, type Property } from "@/lib/property-mapper";

type AddFavoritesBrowseProps = {
  formatPrice: (property: Property) => string;
};

export default function AddFavoritesBrowse({ formatPrice }: AddFavoritesBrowseProps) {
  const { favoriteIds, toggleFavorite } = usePropertyFavorites();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetchListings({ per_page: 24, sort: "newest" }, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setProperties(page.data.map(listingToProperty));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="mt-16 border-t border-[#E7E6E2] pt-12">
      <a id="add-favorites" className="scroll-mt-8" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A58D70]">
            Discover
          </p>
          <h2 className="mt-3 font-serif text-3xl">Add favourites</h2>
          <p className="mt-2 max-w-lg text-sm text-[#858581]">
            Tap the heart on any listing below to save it to your collection.
          </p>
        </div>
        <Link
          href="/Properties"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A58D70] underline underline-offset-4"
        >
          Browse all properties
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-36 animate-pulse bg-[#E7E6E2]" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-8 text-sm text-[#858581]">
          Could not load listings.{" "}
          <Link href="/Properties" className="text-[#A58D70] underline">
            Try the properties page
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => {
            const saved = favoriteIds.has(property.id);
            return (
              <li
                key={property.id}
                className="flex gap-3 border border-[#E7E6E2] bg-white p-3"
              >
                <Link href={`/Properties/${property.id}`} className="shrink-0">
                  {property.image ? (
                    <img
                      src={property.image}
                      alt=""
                      className="h-20 w-20 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center bg-[#EAE8E2] text-[9px] uppercase text-[#858581]">
                      No image
                    </div>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#A58D70]">
                    {property.type}
                  </p>
                  <Link href={`/Properties/${property.id}`}>
                    <h3 className="mt-1 line-clamp-2 font-serif text-lg leading-snug hover:text-[#A58D70]">
                      {property.title}
                    </h3>
                  </Link>
                  <p className="mt-2 font-serif text-sm">
                    {formatPrice(property)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {saved ? (
                      <button
                        type="button"
                        onClick={() => toggleFavorite(property.id)}
                        className="inline-flex min-w-[7.5rem] items-center justify-center border border-[#E7E6E2] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#858581] transition hover:border-[#A58D70] hover:text-[#A58D70]"
                      >
                        Remove favourite
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleFavorite(property.id)}
                        className="inline-flex min-w-[7.5rem] items-center justify-center gap-1.5 border border-[#E7D3B0] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#353A3D] transition hover:border-[#A58D70] hover:text-[#A58D70]"
                      >
                        <span aria-hidden="true">♡</span>
                        Add favourite
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
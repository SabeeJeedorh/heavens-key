"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Property } from "@/lib/property-mapper";

type FavoritesHalfSheetProps = {
  open: boolean;
  onClose: () => void;
  items: Property[];
  totalCount: number;
  formatPrice: (property: Property) => string;
  loading?: boolean;
  onRemoveFavorite: (id: string) => void;
};

export default function FavoritesHalfSheet({
  open,
  onClose,
  items,
  totalCount,
  formatPrice,
  loading = false,
  onRemoveFavorite,
}: FavoritesHalfSheetProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!open) {
      setVisible(false);
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => setVisible(true));

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const preview = items.slice(0, 5);
  const extraCount = Math.max(0, totalCount - preview.length);

  return (
    <div className="fixed inset-0 z-[70] flex justify-end" role="presentation">
      <button
        type="button"
        className={`absolute inset-0 bg-[#171C1A]/50 backdrop-blur-[3px] transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        aria-label="Close favourites"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="favorites-sheet-title"
        className={`relative flex h-full w-full max-w-[min(100%,22rem)] flex-col border-l border-[#E7D3B0]/90 bg-[#FAF9F6] shadow-[-28px_0_90px_rgba(23,28,26,0.22)] transition-transform duration-300 ease-out sm:max-w-md ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="relative shrink-0 overflow-hidden px-6 pb-8 pt-7"
          style={{
            background:
              "linear-gradient(165deg, #353A3D 0%, #2a2f2c 42%, #1f2422 100%)",
          }}
        >
          <div
            className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#A58D70]/25 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-[#E7D3B0]/60 to-transparent"
            aria-hidden
          />

          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#E7D3B0]">
                JIDO · Saved
              </p>
              <h2
                id="favorites-sheet-title"
                className="mt-3 font-serif text-[2rem] leading-[1.1] text-[#FAF9F6]"
              >
                Your
                <span className="block italic text-[#E7D3B0]">favourites</span>
              </h2>
              <p className="mt-3 max-w-[14rem] text-xs leading-relaxed text-white/65">
                {totalCount === 0
                  ? "A quiet corner for spaces you love."
                  : `${totalCount} ${totalCount === 1 ? "place" : "places"} waiting for you.`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 backdrop-blur-sm transition hover:bg-white/20"
              aria-label="Close favourites"
            >
              ✕
            </button>
          </div>

          {readyCountBadge(totalCount, loading)}
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            className="pointer-events-none absolute left-6 top-0 bottom-24 w-px bg-gradient-to-b from-[#E7D3B0] via-[#E7D3B0]/40 to-transparent"
            aria-hidden
          />

          <svg
            className="pointer-events-none absolute left-[1.35rem] top-3 h-3 w-3 text-[#A58D70]"
            viewBox="0 0 12 12"
            fill="currentColor"
            aria-hidden
          >
            <circle cx="6" cy="6" r="5" />
          </svg>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {loading ? (
              <div className="space-y-6 pl-4">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="animate-pulse">
                    <div className="aspect-[3/4] rounded-sm bg-[#E7E6E2]" />
                    <div className="mt-3 h-4 w-2/3 bg-[#E7E6E2]" />
                    <div className="mt-2 h-3 w-1/2 bg-[#E7E6E2]" />
                  </div>
                ))}
              </div>
            ) : preview.length === 0 ? (
              <div className="pl-4 pr-2 pt-6 text-center">
                <p
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-[#E7D3B0] font-serif text-3xl text-[#A58D70]"
                  aria-hidden
                >
                  ♡
                </p>
                <p className="mt-6 font-serif text-2xl leading-snug text-[#353A3D]">
                  Nothing saved yet
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#858581]">
                  Explore listings and tap the heart — they will line up here,
                  one beautiful space at a time.
                </p>
                <Link
                  href="/Properties"
                  onClick={onClose}
                  className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A58D70]"
                >
                  Start browsing
                  <span aria-hidden>→</span>
                </Link>
              </div>
            ) : (
              <ul className="space-y-8 pl-4">
                {preview.map((property, index) => (
                  <li key={property.id} className="relative">
                    {index < preview.length - 1 ? (
                      <span
                        className="absolute -bottom-4 left-1/2 h-8 w-px -translate-x-1/2 bg-[#E7D3B0]/50"
                        aria-hidden
                      />
                    ) : null}
                    <article className="overflow-hidden rounded-sm border border-[#E7E6E2] bg-white shadow-[0_12px_36px_rgba(23,28,26,0.06)]">
                      <Link
                        href={`/Properties/${property.id}`}
                        onClick={onClose}
                        className="group block transition hover:border-[#A58D70]/50"
                      >
                        <div className="relative aspect-[3/4] overflow-hidden bg-[#EAE8E2]">
                          {property.image ? (
                            <img
                              src={property.image}
                              alt=""
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-[0.2em] text-[#858581]">
                              No image
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#171C1A]/75 via-[#171C1A]/25 to-transparent p-4 pt-16">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E7D3B0]">
                              {property.type}
                            </p>
                            <p className="mt-2 line-clamp-2 font-serif text-lg leading-snug text-white">
                              {property.title}
                            </p>
                          </div>
                          <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF9F6]/95 font-serif text-xs text-[#A58D70] shadow-sm">
                            {index + 1}
                          </span>
                        </div>
                        <div className="border-t border-[#E7E6E2]/80 px-4 py-3">
                          <p className="line-clamp-1 text-[11px] text-[#858581]">
                            {property.location}
                          </p>
                          <p className="mt-1 font-serif text-base text-[#353A3D]">
                            {formatPrice(property)}
                          </p>
                        </div>
                      </Link>
                      <div className="grid grid-cols-2 gap-2 border-t border-[#E7E6E2]/80 p-3">
                        <Link
                          href={`/Properties/${property.id}`}
                          onClick={onClose}
                          className="flex min-h-10 items-center justify-center border border-[#E7D3B0] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#353A3D] transition hover:border-[#A58D70] hover:text-[#A58D70]"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(property.id)}
                          className="min-h-10 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#858581] transition hover:bg-[#FAF9F6] hover:text-[#A58D70]"
                        >
                          Remove favourite
                        </button>
                      </div>
                    </article>
                  </li>
                ))}

                {extraCount > 0 ? (
                  <li className="pb-2 pl-0 pt-2 text-center">
                    <p className="font-serif text-sm italic text-[#858581]">
                      +{extraCount} more in your full collection
                    </p>
                  </li>
                ) : null}
              </ul>
            )}
          </div>

          <div className="shrink-0 space-y-3 border-t border-[#E7E6E2] bg-[#FAF9F6]/95 px-6 py-4 backdrop-blur-sm">
            <Link
              href="/Properties"
              onClick={onClose}
              className="flex min-h-12 w-full items-center justify-center border border-[#E7D3B0] bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#353A3D] transition hover:border-[#A58D70] hover:text-[#A58D70]"
            >
              Add more favourites
            </Link>
            <Link
              href="/Properties/favorites"
              onClick={onClose}
              className="flex min-h-12 w-full items-center justify-center gap-2 bg-[#353A3D] px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#A58D70]"
            >
              View full
              <span aria-hidden className="text-[#E7D3B0]">
                →
              </span>
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}

function readyCountBadge(totalCount: number, loading: boolean) {
  if (loading) {
    return (
      <div className="relative mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] text-white/80">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E7D3B0]" />
        Loading…
      </div>
    );
  }
  if (totalCount === 0) return null;
  return (
    <div className="relative mt-6 inline-flex items-center gap-2 rounded-full border border-[#E7D3B0]/40 bg-[#A58D70]/20 px-3 py-1.5">
      <span className="text-[#E7D3B0]" aria-hidden>
        ♥
      </span>
      <span className="text-[11px] font-medium tracking-wide text-[#FAF9F6]">
        {totalCount} saved
      </span>
    </div>
  );
}

"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  fetchListing,
  formatKobo,
  formatListingLocation,
  resolveListingGallery,
} from "@/lib/api/listings";
import type { Listing } from "@/lib/api/types";

function CompareContent() {
  const searchParams = useSearchParams();
  const idsParam = searchParams.get("ids") ?? "";

  const slugs = useMemo(
    () =>
      idsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3),
    [idsParam]
  );

  const [listings, setListings] = useState<Listing[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [currency, setCurrency] = useState<"NGN" | "USD">("NGN");
  const [photoIdx, setPhotoIdx] = useState<Record<number, number>>({});

  const requestKey = slugs.join(",");
  const loading = slugs.length > 0 && loadedKey !== requestKey;

  useEffect(() => {
    if (slugs.length === 0) return;
    const controller = new AbortController();
    Promise.all(
      slugs.map((slug) => fetchListing(slug, controller.signal).catch(() => null))
    ).then((results) => {
      if (controller.signal.aborted) return;
      setListings(results.filter((item): item is Listing => item !== null));
      setLoadedKey(requestKey);
    });
    return () => controller.abort();
  }, [slugs, requestKey]);

  const lowestPrice = useMemo(() => {
    if (listings.length < 2) return null;
    return Math.min(...listings.map((item) => item.price));
  }, [listings]);

  const formatFee = (kobo: number | null | undefined) => {
    if (!kobo) return "—";
    return formatKobo(kobo, currency);
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] px-6 py-16 text-[#353A3D] md:px-12 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E6E2] pb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[#A58D70]">
              Compare Properties
            </p>
            <h1 className="mt-3 font-serif text-4xl">
              Side-by-Side Images &amp; Prices
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 border border-[#E7E6E2] bg-white p-1">
              {(["NGN", "USD"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCurrency(item)}
                  className={`px-3 py-1.5 text-xs transition ${
                    currency === item
                      ? "bg-[#353A3D] text-white"
                      : "text-[#858581] hover:text-[#353A3D]"
                  }`}
                >
                  {item === "NGN" ? "₦ NGN" : "$ USD"}
                </button>
              ))}
            </div>

            <Link
              href="/Properties"
              className="text-xs uppercase tracking-[0.18em] text-[#A58D70] underline underline-offset-4"
            >
              ← Back to Properties
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {slugs.map((s) => (
              <div key={s} className="h-96 animate-pulse bg-[#E7E6E2]" />
            ))}
          </div>
        ) : slugs.length === 0 || listings.length === 0 ? (
          <div className="mt-10 border border-[#E7E6E2] bg-white p-12 text-center">
            <p className="font-serif text-2xl">No properties selected to compare.</p>
            <p className="mt-2 text-xs text-[#858581]">
              Select up to 3 properties using &ldquo;+ Add to Compare&rdquo; on the Properties page.
            </p>
            <Link
              href="/Properties"
              className="mt-6 inline-block bg-[#353A3D] px-6 py-3 text-xs uppercase tracking-widest text-white"
            >
              Browse Properties
            </Link>
          </div>
        ) : (
          <div
            className={`mt-10 grid gap-6 ${
              listings.length === 1
                ? "max-w-md"
                : listings.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
            }`}
          >
            {listings.map((item) => {
              const gallery = resolveListingGallery(item);
              const idx = photoIdx[item.id] ?? 0;
              const currentImg = gallery[idx] ?? null;
              const isLowest = lowestPrice !== null && item.price === lowestPrice;

              return (
                <article
                  key={item.id}
                  className={`flex flex-col border bg-white ${
                    isLowest ? "border-2 border-[#A58D70]" : "border-[#E7E6E2]"
                  }`}
                >
                  {/* IMAGE COMPARISON */}
                  <div className="relative h-60 w-full bg-[#EAE8E2]">
                    {currentImg ? (
                      <img
                        src={currentImg}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.2em] text-[#858581]">
                        No image in backend
                      </div>
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {isLowest && (
                        <span className="bg-[#A58D70] px-2.5 py-1 text-[10px] uppercase tracking-wider text-white">
                          Lowest Price
                        </span>
                      )}
                      <span className="bg-[#353A3D] px-2.5 py-1 text-[10px] uppercase tracking-wider text-white">
                        {gallery.length} {gallery.length === 1 ? "Photo" : "Photos"}
                      </span>
                    </div>

                    {gallery.length > 1 && (
                      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setPhotoIdx((prev) => ({
                              ...prev,
                              [item.id]: (idx - 1 + gallery.length) % gallery.length,
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center bg-black/65 text-xs text-white hover:bg-black"
                        >
                          ‹
                        </button>
                        <span className="bg-black/65 px-2 py-0.5 text-[10px] text-white">
                          {idx + 1} / {gallery.length}
                        </span>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setPhotoIdx((prev) => ({
                              ...prev,
                              [item.id]: (idx + 1) % gallery.length,
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center bg-black/65 text-xs text-white hover:bg-black"
                        >
                          ›
                        </button>
                      </div>
                    )}
                  </div>

                  {/* PRICE & SPECS COMPARISON */}
                  <div className="flex flex-1 flex-col justify-between p-6 text-xs">
                    <div>
                      <p className="uppercase tracking-wider text-[#A58D70]">
                        {item.property_type_label || item.property_type}
                      </p>
                      <h2 className="mt-1 font-serif text-2xl text-[#353A3D]">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-[#858581]">
                        {formatListingLocation(item)}
                      </p>

                      {/* PRICE HIGHLIGHT */}
                      <div className="mt-4 border-y border-[#E7E6E2] py-4">
                        <p className="text-[10px] uppercase tracking-wider text-[#858581]">
                          {item.listing_type === "rent" ? "Rent" : "Asking Price"}
                        </p>
                        <p className="mt-1 font-serif text-2xl text-[#353A3D]">
                          {item.price_is_from ? "From " : ""}
                          {currency === "NGN" && item.price_formatted
                            ? item.price_formatted
                            : formatKobo(item.price, currency)}
                          {item.billing_cycle && (
                            <span className="ml-1 font-sans text-xs text-[#858581]">
                              /{item.billing_cycle === "annually" ? "yr" : item.billing_cycle}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="divide-y divide-[#E7E6E2]">
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Listing</span>
                          <span>{item.listing_type === "rent" ? "For Rent" : "For Sale"}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Status</span>
                          <span>{item.status_label}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Bedrooms</span>
                          <span>{item.bedrooms ?? "—"}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Bathrooms</span>
                          <span>{item.bathrooms ?? "—"}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Size</span>
                          <span>{item.size_sqm ? `${item.size_sqm} m²` : "—"}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Service Charge</span>
                          <span>{formatFee(item.fees?.service_charge)}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Agency Fee</span>
                          <span>{formatFee(item.fees?.agency_fee)}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Legal Fee</span>
                          <span>{formatFee(item.fees?.legal_fee)}</span>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <span className="text-[#858581]">Caution Deposit</span>
                          <span>{formatFee(item.fees?.caution_deposit)}</span>
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/Properties/${item.slug}`}
                      className="mt-6 block bg-[#353A3D] py-3 text-center uppercase tracking-widest text-white transition hover:bg-[#A58D70]"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF9F6] px-6 py-16 text-[#353A3D]">
          <div className="mx-auto max-w-6xl">
            <div className="h-10 w-64 animate-pulse bg-[#E7E6E2]" />
          </div>
        </main>
      }
    >
      <CompareContent />
    </Suspense>
  );
}

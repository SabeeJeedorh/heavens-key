
"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import {
  fetchLanding,
  fetchListings,
  formatKobo,
  formatListingLocation,
  NGN_PER_USD,
  resolveListingCover,
  resolveListingGallery,
  resolveListingVideoUrl,
} from "@/lib/api/listings";
import type { Listing, ListingFilters } from "@/lib/api/types";
import PageBackLink from "@/components/PageBackLink";

type Currency = "NGN" | "USD";
type PropertyStatus = "For Sale" | "For Rent";

type Property = {
  id: string;
  title: string;
  description: string | null;
  location: string;
  city: string;
  lga: string | null;
  state: string | null;
  type: string;
  typeSlug: string;
  status: PropertyStatus;
  availabilityLabel: string;
  isAvailable: boolean;
  bedrooms: number;
  bathrooms: number;
  area: number;
  unitsCount: number;
  photoCount: number;
  hasVideo: boolean;
  serviceCharge: number | null;
  priceNGN: number;
  priceUSD: number;
  priceFormatted: string;
  priceIsFrom: boolean;
  billingCycle: string | null;
  image: string | null;
  images: string[];
  featured: boolean;
};

type SavedFavorite = {
  id: string;
  addedAt: number;
};

function toProperty(listing: Listing): Property {
  const priceNGN = Math.round(listing.price / 100);
  const cover = resolveListingCover(listing);
  const images = resolveListingGallery(listing);
  return {
    id: listing.slug,
    title: listing.title,
    description: listing.description,
    location: formatListingLocation(listing),
    city: listing.city ?? "",
    lga: listing.lga,
    state: listing.state,
    type: listing.property_type_label || listing.property_type,
    typeSlug: listing.property_type,
    status: listing.listing_type === "rent" ? "For Rent" : "For Sale",
    availabilityLabel: listing.status_label,
    isAvailable: listing.status === "available",
    bedrooms: listing.bedrooms ?? 0,
    bathrooms: listing.bathrooms ?? 0,
    area: listing.size_sqm ?? 0,
    unitsCount: listing.units_count ?? 0,
    photoCount: images.length,
    hasVideo: Boolean(resolveListingVideoUrl(listing) || listing.video?.embed_url),
    serviceCharge: listing.fees?.service_charge ?? null,
    priceNGN,
    priceUSD: Math.round(priceNGN / NGN_PER_USD),
    priceFormatted: listing.price_formatted,
    priceIsFrom: listing.price_is_from,
    billingCycle: listing.billing_cycle,
    image: cover,
    images,
    featured: listing.is_featured,
  };
}

const SORT_MAP: Record<string, ListingFilters["sort"]> = {
  featured: "newest", // API puts featured listings first
  low: "price_asc",
  high: "price_desc",
};

const KNOWN_TYPES: Array<{ slug: string; label: string }> = [
  { slug: "apartment", label: "Apartment / Flat" },
  { slug: "detached", label: "Detached House" },
  { slug: "duplex", label: "Duplex" },
  { slug: "bungalow", label: "Bungalow" },
  { slug: "terrace", label: "Terraced House" },
  { slug: "self-contained", label: "Self-contained" },
  { slug: "office", label: "Commercial / Office" },
  { slug: "shop", label: "Shop" },
  { slug: "land", label: "Land" },
];

function normalizeTypeFilter(value: string | null | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return "All";
  return trimmed;
}

function PropertiesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const typeFromUrl = searchParams.get("type");

  const [currency, setCurrency] = useState<Currency>("NGN");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [city, setCity] = useState("All Locations");
  const [sort, setSort] = useState("featured");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [favorites, setFavorites] = useState<SavedFavorite[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [known, setKnown] = useState<Record<string, Property>>({});
  const [cities, setCities] = useState<string[]>([]);
  const [propertyTypes, setPropertyTypes] = useState(KNOWN_TYPES);
  const [loadedKey, setLoadedKey] = useState("");
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [comparison, setComparison] = useState<string[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState<Record<string, number>>({});

  const replaceTypeInUrl = useCallback(
    (slug: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (slug === "All") params.delete("type");
      else params.set("type", slug);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const nextCategory = normalizeTypeFilter(typeFromUrl);
    setCategory((current) => (current === nextCategory ? current : nextCategory));
    setPage(1);
  }, [typeFromUrl]);

  useEffect(() => {
    if (!typeFromUrl?.trim()) return;
    const target = document.getElementById("property-results");
    if (!target) return;
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }, [typeFromUrl]);

  const setCategoryFilter = (value: string) => {
    setCategory(value);
    setPage(1);
    replaceTypeInUrl(value);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchLanding(controller.signal)
      .then((landing) => {
        if (landing.cities?.length) {
          setCities((current) =>
            [...new Set([...current, ...landing.cities.filter(Boolean)])].sort()
          );
        }
        if (landing.property_types?.length) {
          setPropertyTypes(
            landing.property_types.map((type) => ({
              slug: type.slug,
              label: type.name,
            }))
          );
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const formatPrice = (property: Property) => {
    const base =
      currency === "NGN" && property.priceFormatted
        ? property.priceFormatted
        : formatKobo(property.priceNGN * 100, currency);
    return `${property.priceIsFrom ? "From " : ""}${base}`;
  };

  const filteredProperties = properties;

  const filters = useMemo<ListingFilters>(() => {
    const toNaira = (value: string) =>
      value === ""
        ? undefined
        : currency === "NGN"
          ? Number(value)
          : Math.round(Number(value) * NGN_PER_USD);

    return {
      q: search || undefined,
      property_type: category !== "All" ? category : undefined,
      listing_type:
        status === "For Sale" ? "sale" : status === "For Rent" ? "rent" : undefined,
      city: city !== "All Locations" ? city : undefined,
      min_price: toNaira(minPrice),
      max_price: toNaira(maxPrice),
      sort: SORT_MAP[sort],
      per_page: 24,
      page,
    };
  }, [search, category, status, city, minPrice, maxPrice, sort, currency, page]);

  const queryKey = `${reloadKey}:${JSON.stringify(filters)}`;
  const loading = loadedKey !== queryKey;
  const loadError = failure?.key === queryKey ? failure.message : "";

  useEffect(() => {
    const controller = new AbortController();
    fetchListings(filters, controller.signal)
      .then((res) => {
        const mapped = res.data.map(toProperty);
        setProperties(mapped);
        setTotalCount(res.meta.total);
        setLastPage(res.meta.last_page);
        setKnown((current) => ({
          ...current,
          ...Object.fromEntries(mapped.map((property) => [property.id, property])),
        }));
        setCities((current) =>
          [
            ...new Set([...current, ...mapped.map((p) => p.city).filter(Boolean)]),
          ].sort()
        );
        setPropertyTypes((current) => {
          const map = new Map(current.map((t) => [t.slug, t.label]));
          for (const p of mapped) {
            if (p.typeSlug && p.type) map.set(p.typeSlug, p.type);
          }
          return [...map.entries()].map(([slug, label]) => ({ slug, label }));
        });
        setLoadedKey(queryKey);
      })
      .catch((error: unknown) => {
        if ((error as Error).name === "AbortError") return;
        setFailure({
          key: queryKey,
          message:
            error instanceof ApiError
              ? error.message
              : "Could not load properties. Please try again.",
        });
        setLoadedKey(queryKey);
      });

    return () => controller.abort();
  }, [filters, queryKey]);

  const recentFavorites = useMemo(() => {
    return [...favorites]
      .sort((a, b) => b.addedAt - a.addedAt)
      .map((favorite) =>
        known[favorite.id]
      )
      .filter((property): property is Property => Boolean(property));
  }, [favorites, known]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((favorite) => favorite.id)),
    [favorites]
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem("jido-favorites");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const restored = parsed.flatMap((item) => {
            if (typeof item === "string") {
              return [{ id: item, addedAt: 0 }];
            }
            if (
              item &&
              typeof item === "object" &&
              typeof item.id === "string"
            ) {
              return [
                {
                  id: item.id,
                  addedAt: typeof item.addedAt === "number" ? item.addedAt : 0,
                },
              ];
            }
            return [];
          });
          setFavorites(restored);
        }
      }
    } catch {
      // Keep an empty list when saved favorites cannot be read.
    }
    setFavoritesReady(true);
  }, []);

  useEffect(() => {
    if (!favoritesReady) return;
    localStorage.setItem("jido-favorites", JSON.stringify(favorites));
  }, [favorites, favoritesReady]);

  const toggleFavorite = (id: string) => {
    setFavorites((current) =>
      current.some((favorite) => favorite.id === id)
        ? current.filter((favorite) => favorite.id !== id)
        : [{ id, addedAt: Date.now() }, ...current]
    );
  };

  const runSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    document.getElementById("property-results")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  const toggleComparison = (id: string) => {
    setComparison((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      if (current.length >= 3) {
        alert("You can compare up to 3 properties at a time.");
        return current;
      }

      return [...current, id];
    });
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategoryFilter("All");
    setStatus("All");
    setCity("All Locations");
    setMinPrice("");
    setMaxPrice("");
    setSort("featured");
    setPage(1);
  };

  return (
    <main
      className={`min-h-screen bg-[#FAF9F6] text-[#353A3D] ${
        comparison.length > 0 ? "pb-36 sm:pb-28" : ""
      }`}
    >

      <div className="border-b border-[#E7E6E2] bg-white px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <PageBackLink href="/" label="Back to Home" />
        </div>
      </div>

      {/* PAGE HERO */}
      <section className="px-6 md:px-12 lg:px-20 pt-12 md:pt-16 pb-12">
        <div className="max-w-7xl mx-auto">

          <p className="text-[#A58D70] text-xs uppercase tracking-[0.3em] mb-6">
            The JIDO Collection
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">

            <div className="max-w-2xl">
              <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl leading-[1.08]">
                Find a place
                <span className="block italic text-[#A58D70]">
                  to call yours.
                </span>
              </h1>

              <p className="mt-7 text-[#858581] leading-8 max-w-xl">
                Explore thoughtfully selected properties, discover
                new opportunities and find a space that feels right
                for you.
              </p>
            </div>

            <a
              href="#recent-favorites"
              className="inline-flex w-full items-center justify-center gap-3 border border-[#A58D70] bg-white px-5 py-3.5 text-sm text-[#353A3D] touch-manipulation sm:w-auto sm:justify-start"
            >
              <span className="text-lg leading-none text-[#A58D70]">♥</span>
              {recentFavorites.length === 0
                ? "No favorites yet"
                : `${recentFavorites.length} favorite${
                    recentFavorites.length === 1 ? "" : "s"
                  } saved`}
            </a>

          </div>
        </div>
      </section>

      <section id="recent-favorites" className="scroll-mt-8 px-6 pb-14 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl border border-[#E7D3B0] bg-white p-5 md:p-7">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#A58D70]">
                Your favorites
              </p>
              <h2 className="font-serif text-3xl md:text-4xl">
                Recently added favorites
              </h2>
            </div>
            <p className="text-sm text-[#858581]">
              {recentFavorites.length === 0
                ? "Save a property and it appears here."
                : "Newest saves are shown first."}
            </p>
          </div>

          {recentFavorites.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentFavorites.map((property, index) => (
                <article
                  key={property.id}
                  className="flex min-w-0 gap-3 border border-[#A58D70]/40 bg-[#FAF9F6] p-3 sm:gap-4"
                >
                  {property.image ? (
                    <img
                      src={property.image}
                      alt=""
                      className="h-24 w-24 shrink-0 object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center bg-[#EAE8E2] text-[10px] uppercase tracking-wider text-[#858581]">
                      No image
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#A58D70]">
                      {index === 0 ? "Just added" : "Favorite"} · {property.type}
                    </p>
                    <h3 className="mt-2 line-clamp-2 font-serif text-lg leading-snug sm:truncate sm:line-clamp-none">
                      {property.title}
                    </h3>
                    <p className="mt-1 truncate text-xs text-[#858581]">
                      {property.location}
                    </p>
                    <p className="mt-3 font-serif text-base">
                      {formatPrice(property)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-[#E7D3B0] px-6 py-10 text-center">
              <p className="font-serif text-2xl">Your list is empty.</p>
              <p className="mt-3 text-sm text-[#858581]">
                Use the Favorite button on any property below.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SEARCH AREA */}
      <section className="px-6 md:px-12 lg:px-20 pb-14">
        <div className="max-w-7xl mx-auto bg-white border border-[#E7E6E2] p-5 md:p-7">

          <label
            htmlFor="property-search"
            className="block text-xs uppercase tracking-[0.2em] text-[#858581] mb-4"
          >
            Where would you like to live?
          </label>

          <form onSubmit={runSearch} className="flex flex-col md:flex-row gap-4">

            <div className="flex-1 flex items-center gap-3 bg-[#FAF9F6] px-4">
              <span className="text-[#A58D70]">⌕</span>

              <input
                id="property-search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by property name or location..."
                className="w-full bg-transparent py-4 text-sm outline-none"
              />
            </div>

            <button
              type="submit"
              className="bg-[#353A3D] text-white px-10 py-4 text-sm hover:bg-[#A58D70] transition-colors"
            >
              Search Properties
            </button>

          </form>
        </div>
      </section>

      {/* PROPERTY COLLECTION */}
      <section id="property-results" className="scroll-mt-8 px-6 md:px-12 lg:px-20 pb-28">
        <div className="max-w-7xl mx-auto">

          {/* SECTION HEADING */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">

            <div>
              <p className="text-[#A58D70] uppercase tracking-[0.25em] text-xs mb-4">
                Explore Properties
              </p>

              <h2 className="font-serif text-3xl md:text-4xl">
                Find your next opportunity.
              </h2>

              <p className="text-sm text-[#858581] mt-3">
                {loading ? "Loading properties..." : `${totalCount} properties found`}
              </p>
            </div>

            {/* CURRENCY SWITCH */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#858581] uppercase tracking-wider">
                Currency
              </span>

              <div className="flex bg-white border border-[#E7E6E2] p-1">
                {(["NGN", "USD"] as Currency[]).map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setCurrency(item);
                      setMinPrice("");
                      setMaxPrice("");
                    }}
                    className={`px-5 py-2 text-xs transition-colors ${
                      currency === item
                        ? "bg-[#353A3D] text-white"
                        : "text-[#858581] hover:text-[#353A3D]"
                    }`}
                  >
                    {item === "NGN" ? "₦ NGN" : "$ USD"}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* FILTERS */}
          <div className="bg-white border border-[#E7E6E2] p-5 md:p-6 mb-9">

            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-xl">Refine your search</h3>

              <button
                onClick={clearFilters}
                className="text-xs text-[#A58D70] underline underline-offset-4"
              >
                Clear all filters
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">

              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Property Type
                </label>

                <select
                  value={
                    category === "All" || propertyTypes.some((item) => item.slug === category)
                      ? category
                      : "All"
                  }
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none"
                >
                  <option value="All">All Properties</option>
                  {propertyTypes.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Location
                </label>

                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none"
                >
                  <option>All Locations</option>
                  {cities.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Listing Status
                </label>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none"
                >
                  <option value="All">All Status</option>
                  <option value="For Sale">For Sale</option>
                  <option value="For Rent">For Rent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Sort By
                </label>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="low">Price: Low to High</option>
                  <option value="high">Price: High to Low</option>
                </select>
              </div>

            </div>

            <div className="grid sm:grid-cols-2 gap-5 mt-6">
              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Minimum Price ({currency})
                </label>

                <input
                  type="number"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Enter minimum price"
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none focus:border-[#A58D70]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#858581] mb-3">
                  Maximum Price ({currency})
                </label>

                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Enter maximum price"
                  className="w-full bg-[#FAF9F6] border border-[#E7E6E2] px-4 py-3 text-sm outline-none focus:border-[#A58D70]"
                />
              </div>
            </div>

          </div>

          {/* PROPERTY GRID */}
          {loadError ? (

            <div role="alert" className="text-center py-24 bg-white border border-[#E7E6E2]">
              <p className="font-serif text-3xl mb-4">We couldn&apos;t load properties.</p>
              <p className="text-sm text-[#858581] mb-7">{loadError}</p>
              <button
                onClick={() => setReloadKey((key) => key + 1)}
                className="bg-[#353A3D] text-white px-7 py-3 text-sm"
              >
                Try Again
              </button>
            </div>

          ) : loading && properties.length === 0 ? (

            <div aria-busy="true" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-96 animate-pulse bg-[#E7E6E2]" />
              ))}
            </div>

          ) : filteredProperties.length > 0 ? (

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">

              {filteredProperties.map((property) => (

                <article
                  key={property.id}
                  className={`group overflow-hidden bg-white ${
                    favoriteIds.has(property.id)
                      ? "border-2 border-[#A58D70]"
                      : "border border-[#E7E6E2]"
                  }`}
                >

                  {/* IMAGE */}
                  <div className="relative h-[250px] overflow-hidden bg-[#EAE8E2]">

                    {(() => {
                      const currentImg =
                        property.images[activePhotoIndex[property.id] ?? 0] ??
                        property.image;
                      return currentImg ? (
                        <img
                          src={currentImg}
                          alt={property.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.2em] text-[#858581]">
                          No image in backend
                        </div>
                      );
                    })()}

                    <div className="pointer-events-none absolute top-3 left-3 right-14 z-[1] flex max-w-[calc(100%-3.5rem)] flex-wrap gap-1.5 sm:top-4 sm:left-4 sm:right-20 sm:gap-2">
                      {property.featured && (
                        <span className="bg-[#FAF9F6] text-[#353A3D] px-3 py-2 text-[10px] uppercase tracking-wider">
                          Featured
                        </span>
                      )}

                      <span className="bg-[#353A3D] text-white px-3 py-2 text-[10px] uppercase tracking-wider">
                        {property.status}
                      </span>

                      {!property.isAvailable && (
                        <span className="bg-[#A58D70] text-white px-3 py-2 text-[10px] uppercase tracking-wider">
                          {property.availabilityLabel}
                        </span>
                      )}

                      {property.photoCount > 1 && (
                        <span className="bg-black/65 text-white px-3 py-2 text-[10px] uppercase tracking-wider">
                          {(activePhotoIndex[property.id] ?? 0) + 1}/{property.photoCount} Photos
                        </span>
                      )}

                      {property.hasVideo && (
                        <span className="bg-black/65 text-white px-3 py-2 text-[10px] uppercase tracking-wider">
                          Video Tour
                        </span>
                      )}
                    </div>

                    {property.images.length > 1 && (
                      <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between">
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setActivePhotoIndex((prev) => ({
                              ...prev,
                              [property.id]:
                                ((prev[property.id] ?? 0) - 1 + property.images.length) %
                                property.images.length,
                            }))
                          }
                          className="flex h-9 w-9 touch-manipulation items-center justify-center bg-black/60 text-sm text-white hover:bg-black/80 sm:h-7 sm:w-7 sm:text-xs"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setActivePhotoIndex((prev) => ({
                              ...prev,
                              [property.id]:
                                ((prev[property.id] ?? 0) + 1) % property.images.length,
                            }))
                          }
                          className="flex h-9 w-9 touch-manipulation items-center justify-center bg-black/60 text-sm text-white hover:bg-black/80 sm:h-7 sm:w-7 sm:text-xs"
                        >
                          ›
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleFavorite(property.id)}
                      aria-label={
                        favoriteIds.has(property.id)
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      aria-pressed={favoriteIds.has(property.id)}
                      className={`absolute top-3 right-3 z-10 flex min-h-11 min-w-11 touch-manipulation items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-medium uppercase tracking-[0.16em] shadow-lg transition-colors sm:top-4 sm:right-4 sm:min-h-0 sm:min-w-0 sm:rounded-none sm:px-4 sm:py-2.5 ${
                        favoriteIds.has(property.id)
                          ? "bg-[#A58D70] text-white"
                          : "bg-white text-[#353A3D] ring-1 ring-[#A58D70] hover:bg-[#A58D70] hover:text-white active:bg-[#A58D70] active:text-white"
                      }`}
                    >
                      <span aria-hidden="true" className="text-lg leading-none sm:text-base">
                        {favoriteIds.has(property.id) ? "♥" : "♡"}
                      </span>
                      <span className="hidden sm:inline">
                        {favoriteIds.has(property.id) ? "Favorited" : "Favorite"}
                      </span>
                    </button>

                  </div>

                  {/* DETAILS */}
                  <div className="p-6">

                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70] mb-3">
                      {property.type}
                    </p>

                    <h3 className="font-serif text-xl mb-2 group-hover:text-[#A58D70] transition-colors">
                      {property.title}
                    </h3>

                    <p className="text-xs text-[#858581] mb-3">
                      <span className="mr-2">⌖</span>
                      {property.location}
                      {property.lga ? ` · ${property.lga}` : ""}
                    </p>

                    {property.description && (
                      <p className="mb-5 line-clamp-2 text-xs leading-relaxed text-[#77736E]">
                        {property.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 border-y border-[#E7E6E2] py-4 text-xs text-[#777774]">

                      {property.bedrooms > 0 && (
                        <span>{property.bedrooms} Beds</span>
                      )}

                      {property.bathrooms > 0 && (
                        <span>{property.bathrooms} Baths</span>
                      )}

                      {property.area > 0 && (
                        <span>{property.area.toLocaleString()} m²</span>
                      )}

                      {property.unitsCount > 1 && (
                        <span>{property.unitsCount} Units</span>
                      )}

                    </div>

                    <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-3">

                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-[#999] mb-2">
                          {property.status === "For Rent" ? "Rent" : "Asking Price"}
                        </p>

                        <p className="font-serif text-xl break-words">
                          {formatPrice(property)}
                          {property.billingCycle && (
                            <span className="ml-1 font-sans text-xs text-[#858581]">
                              /{property.billingCycle === "annually" ? "yr" : property.billingCycle}
                            </span>
                          )}
                        </p>
                      </div>

                      <Link
                        href={`/Properties/${property.id}`}
                        className="shrink-0 self-start text-xs text-[#A58D70] border-b border-[#A58D70] pb-1 hover:text-[#353A3D] sm:self-auto"
                      >
                        View Details ↗
                      </Link>

                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-2 sm:mt-6">
                      <button
                        type="button"
                        onClick={() => toggleComparison(property.id)}
                        className={`min-h-11 w-full touch-manipulation border px-3 py-3 text-xs transition-colors sm:min-h-0 ${
                          comparison.includes(property.id)
                            ? "bg-[#353A3D] text-white border-[#353A3D]"
                            : "border-[#E7E6E2] hover:border-[#A58D70] active:border-[#A58D70]"
                        }`}
                      >
                        <span className="sm:hidden">
                          {comparison.includes(property.id)
                            ? "✓ In compare list"
                            : "+ Compare"}
                        </span>
                        <span className="hidden sm:inline">
                          {comparison.includes(property.id)
                            ? "✓ Added to Compare"
                            : "+ Add to Compare"}
                        </span>
                      </button>
                    </div>

                  </div>
                </article>

              ))}

            </div>

          ) : (

            <div className="text-center py-24 bg-white border border-[#E7E6E2]">
              <p className="font-serif text-3xl mb-4">
                No properties found.
              </p>

              <p className="text-sm text-[#858581] mb-7">
                Try adjusting your search or filters.
              </p>

              <button
                onClick={clearFilters}
                className="bg-[#353A3D] text-white px-7 py-3 text-sm"
              >
                Clear Filters
              </button>
            </div>

          )}

          {!loading && !loadError && lastPage > 1 && (
            <div className="mt-12 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="border border-[#E7E6E2] bg-white px-5 py-2.5 text-xs disabled:opacity-40 hover:border-[#A58D70]"
              >
                ← Previous
              </button>
              <span className="text-xs text-[#858581]">
                Page {page} of {lastPage}
              </span>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                className="border border-[#E7E6E2] bg-white px-5 py-2.5 text-xs disabled:opacity-40 hover:border-[#A58D70]"
              >
                Next →
              </button>
            </div>
          )}

        </div>
      </section>

      {/* COMPARISON BAR */}
      {comparison.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#353A3D] text-white shadow-2xl pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">

            <div className="text-center sm:text-left">
              <p className="font-serif text-lg sm:text-xl">
                Compare Properties
              </p>
              <p className="mt-1 text-xs text-white/60">
                {comparison.length} of 3 properties selected
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link
                href={`/compare?ids=${comparison.join(",")}`}
                className="flex min-h-11 w-full items-center justify-center touch-manipulation bg-[#C0A98A] px-7 py-3 text-center text-sm text-[#353A3D] transition-colors hover:bg-white sm:min-h-0 sm:w-auto"
              >
                Compare Now ↗
              </Link>
              <button
                type="button"
                onClick={() => setComparison([])}
                className="min-h-11 w-full touch-manipulation border border-white/25 px-4 py-3 text-xs text-white/90 sm:min-h-0 sm:w-auto sm:border-0 sm:px-2 sm:py-0 sm:underline"
              >
                Clear selection
              </button>
            </div>

          </div>
        </div>
      )}

    </main>
  );
}

function PropertiesPageFallback() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#353A3D]">
      <div className="border-b border-[#E7E6E2] bg-white px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <PageBackLink href="/" label="Back to Home" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6 py-24 md:px-12 lg:px-20">
        <div className="h-8 w-48 animate-pulse bg-[#E7E6E2]" />
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-96 animate-pulse bg-[#E7E6E2]" />
          ))}
        </div>
      </div>
    </main>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense fallback={<PropertiesPageFallback />}>
      <PropertiesPageContent />
    </Suspense>
  );
}

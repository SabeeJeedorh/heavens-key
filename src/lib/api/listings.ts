import { api, assetUrl } from "./client";
import type { LandingData, Listing, ListingFilters, Paginated } from "./types";

export const NGN_PER_USD = Number(process.env.NEXT_PUBLIC_NGN_PER_USD) || 1500;

const EMPTY_PAGINATED: Paginated<Listing> = {
  data: [],
  links: { first: null, last: null, prev: null, next: null },
  meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
};

export function parsePaginatedListings(payload: unknown): Paginated<Listing> {
  if (!payload || typeof payload !== "object") return EMPTY_PAGINATED;
  const body = payload as Record<string, unknown>;
  const nested =
    body.data && typeof body.data === "object" && !Array.isArray(body.data)
      ? (body.data as Record<string, unknown>)
      : null;
  const source = nested ?? body;
  const data = Array.isArray(source.data) ? (source.data as Listing[]) : [];
  const metaRaw = source.meta;
  const meta =
    metaRaw && typeof metaRaw === "object"
      ? {
          current_page: Number((metaRaw as Record<string, unknown>).current_page) || 1,
          last_page: Number((metaRaw as Record<string, unknown>).last_page) || 1,
          per_page:
            Number((metaRaw as Record<string, unknown>).per_page) || data.length || 15,
          total: Number((metaRaw as Record<string, unknown>).total ?? data.length),
        }
      : { ...EMPTY_PAGINATED.meta, total: data.length, per_page: data.length || 15 };
  const linksRaw = source.links;
  const links =
    linksRaw && typeof linksRaw === "object"
      ? (linksRaw as Paginated<Listing>["links"])
      : EMPTY_PAGINATED.links;
  return { data, links, meta };
}

export async function fetchListings(
  filters: ListingFilters = {},
  signal?: AbortSignal
): Promise<Paginated<Listing>> {
  const response = await api<unknown>("/listings", {
    query: filters as Record<string, string | number | boolean | string[]>,
    auth: false,
    signal,
  });
  return parsePaginatedListings(response);
}

export async function fetchListing(slug: string, signal?: AbortSignal): Promise<Listing> {
  const response = await api<{ data: Listing } | Listing>(
    `/listings/${encodeURIComponent(slug)}`,
    { auth: false, signal }
  );
  if (response && typeof response === "object" && "data" in response) {
    return (response as { data: Listing }).data;
  }
  return response as Listing;
}

export function sendInquiry(
  slug: string,
  input: { name: string; email: string; phone?: string; message: string },
) {
  return api<{ message?: string }>(`/listings/${encodeURIComponent(slug)}/inquiries`, {
    method: "POST",
    body: input,
    auth: false,
  });
}

export function formatKobo(kobo: number, currency: "NGN" | "USD" = "NGN"): string {
  const naira = Math.round(kobo / 100);
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Math.round(naira / NGN_PER_USD));
  }
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(naira);
}

export function formatListingLocation(listing: Pick<Listing, "address" | "city" | "lga" | "state">): string {
  return (
    [listing.address, listing.city, listing.state]
      .filter((part): part is string => Boolean(part && part.trim()))
      .slice(0, 3)
      .join(", ") || "Nigeria"
  );
}

/** Returns the exact backend cover image URL, or null when the backend has no image. */
export function resolveListingCover(
  listing: Pick<Listing, "cover_image" | "cover_thumbnail">,
): string | null {
  return assetUrl(listing.cover_thumbnail ?? listing.cover_image);
}

/** Returns the exact backend gallery image URLs, or [] when the backend has none. */
export function resolveListingGallery(
  listing: Pick<Listing, "gallery" | "images" | "cover_image">,
): string[] {
  const urls: string[] = [];
  if (listing.gallery && listing.gallery.length > 0) {
    for (const item of listing.gallery) {
      const resolved = assetUrl(item.url);
      if (resolved && !urls.includes(resolved)) urls.push(resolved);
    }
  } else if (listing.images && listing.images.length > 0) {
    for (const img of listing.images) {
      const resolved = assetUrl(img);
      if (resolved && !urls.includes(resolved)) urls.push(resolved);
    }
  } else if (listing.cover_image) {
    const resolved = assetUrl(listing.cover_image);
    if (resolved) urls.push(resolved);
  }
  return urls;
}

export function resolveListingVideoUrl(listing: Pick<Listing, "video" | "video_url">): string | null {
  const raw = listing.video?.url ?? listing.video_url ?? null;
  return assetUrl(raw);
}

export async function fetchLanding(signal?: AbortSignal): Promise<LandingData> {
  const response = await api<{ data: LandingData }>("/public/landing", {
    auth: false,
    signal,
  });
  return response.data;
}

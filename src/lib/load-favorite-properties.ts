import { fetchListing, fetchListings } from "@/lib/api/listings";
import { listingToProperty, type Property } from "@/lib/property-mapper";
import type { Listing } from "@/lib/api/types";

async function findListingsByNumericIds(
  ids: string[],
  signal?: AbortSignal
): Promise<Map<string, Listing>> {
  const wanted = new Set(ids.filter((id) => /^\d+$/.test(id)));
  if (wanted.size === 0) return new Map();

  const found = new Map<string, Listing>();
  let page = 1;
  let lastPage = 1;

  do {
    const batch = await fetchListings({ per_page: 50, page }, signal);
    lastPage = batch.meta.last_page;
    for (const listing of batch.data) {
      const key = String(listing.id);
      if (wanted.has(key)) found.set(key, listing);
    }
    page += 1;
  } while (page <= lastPage && found.size < wanted.size);

  return found;
}

export async function loadFavoriteProperties(
  sortedIds: string[],
  signal?: AbortSignal
): Promise<Property[]> {
  if (sortedIds.length === 0) return [];

  const byKey = new Map<string, Property>();
  const needLegacyLookup: string[] = [];

  const results = await Promise.all(
    sortedIds.map(async (id) => {
      const listing = await fetchListing(id, signal).catch(() => null);
      return { id, listing };
    })
  );

  for (const { id, listing } of results) {
    if (listing) {
      const property = listingToProperty(listing);
      byKey.set(id, property);
      byKey.set(property.id, property);
      continue;
    }
    if (/^\d+$/.test(id)) needLegacyLookup.push(id);
  }

  if (needLegacyLookup.length > 0) {
    const legacy = await findListingsByNumericIds(needLegacyLookup, signal);
    for (const [numericId, listing] of legacy) {
      const property = listingToProperty(listing);
      byKey.set(numericId, property);
      byKey.set(property.id, property);
    }
  }

  return sortedIds
    .map((id) => byKey.get(id))
    .filter((property): property is Property => Boolean(property));
}
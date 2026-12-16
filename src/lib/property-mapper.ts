import {
  formatListingLocation,
  NGN_PER_USD,
  resolveListingCover,
  resolveListingGallery,
  resolveListingVideoUrl,
} from "@/lib/api/listings";
import type { Listing } from "@/lib/api/types";

export type PropertyStatus = "For Sale" | "For Rent";

export type Property = {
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

export function listingToProperty(listing: Listing): Property {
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
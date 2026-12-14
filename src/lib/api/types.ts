/** Types mirroring backend/app/Http/Resources and Api\V1 controllers. */

export type ApiUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  user_type: string;
  roles: string[];
  email_verified_at: string | null;
};

export type AuthResponse = { message: string; token: string; user: ApiUser };

export type ListingType = "rent" | "sale";

export type PropertyFees = {
  service_charge: number | null;
  caution_deposit: number | null;
  agency_fee: number | null;
  legal_fee: number | null;
};

export type PropertyVideo = {
  type: "upload" | "youtube" | "vimeo" | string;
  url: string | null;
  embed_url: string | null;
};

export type PropertyGalleryItem = {
  url: string;
  thumbnail_url: string | null;
};

export type PropertyUnit = {
  id: number;
  name: string;
  bedrooms: number | null;
  bathrooms: number | null;
  size_sqm: number | null;
  price: number; // kobo
  price_formatted: string;
  status: string;
  status_label: string;
};

export type Listing = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  listing_type: ListingType;
  status: string;
  status_label: string;
  price: number; // kobo
  price_formatted: string;
  price_is_from: boolean;
  billing_cycle: string | null;
  fees?: PropertyFees;
  property_type: string;
  property_type_label: string;
  address: string | null;
  city: string | null;
  lga: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  place_id: string | null;
  map_query: string | null;
  maps_url: string | null;
  maps_embed_url: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  size_sqm: number | null;
  amenities?: string[];
  amenity_ids?: number[];
  video_url?: string | null;
  video?: PropertyVideo | null;
  is_featured: boolean;
  cover_image?: string | null;
  cover_thumbnail?: string | null;
  images?: string[];
  gallery?: PropertyGalleryItem[];
  units?: PropertyUnit[];
  units_count: number | null;
  available_units_count?: number | null;
  landlord?: { id: number; name: string } | null;
  agent?: { id: number; name: string } | null;
  published_at: string | null;
  created_at?: string | null;
};

export type Paginated<T> = {
  data: T[];
  links: { first: string | null; last: string | null; prev: string | null; next: string | null };
  meta: { current_page: number; last_page: number; per_page: number; total: number };
};

export type ListingFilters = {
  q?: string;
  listing_type?: ListingType;
  property_type?: string;
  min_price?: number | string; // NAIRA
  max_price?: number | string; // NAIRA
  bedrooms?: number | string;
  bathrooms?: number | string;
  city?: string;
  state?: string;
  amenities?: string[];
  featured?: boolean;
  sort?: "newest" | "price_asc" | "price_desc";
  per_page?: number;
  page?: number;
};

export type LandingData = {
  branding: {
    site_name: string;
    logo_url: string;
    logo_dark_url: string;
    logo_alt: string;
    site_tagline: string;
  };
  hero: {
    headline_line1: string;
    headline_accent: string;
    description: string;
    media_type: string;
    media_url: string;
    background_image: string;
  };
  about: {
    section_label: string;
    title: string;
    title_accent: string;
    description: string;
    points: string[];
    experience_value: string;
    experience_title: string;
    experience_description: string;
  };
  live_stats: {
    properties: number;
    tenants: number;
    cities: number;
    active_leases: number;
  };
  featured_properties: Listing[];
  cities: string[];
  property_types?: { slug: string; name: string }[];
  contact: {
    email: string;
    phone: string;
    address: string;
    hours: string;
  };
};

export type Wallet = {
  id: number;
  balance: number;
  balance_formatted: string;
  currency: string;
  is_frozen: boolean;
  frozen_reason: string | null;
  virtual_account: {
    number: string;
    bank: string;
    name: string;
  } | null;
};

export type WalletTransaction = {
  id: number;
  type: "credit" | "debit" | string;
  category: string;
  category_label: string;
  amount: number;
  amount_formatted: string;
  balance_after: number;
  balance_after_formatted: string;
  reference: string;
  description: string | null;
  created_at: string;
};

export type RentalApplication = {
  id: number;
  status: string;
  desired_start_date: string | null;
  occupation: string | null;
  message: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  property?: Listing | null;
  unit?: PropertyUnit | null;
  created_at: string;
};

export type SaleInstalment = {
  id: number;
  reference: string;
  sequence: number;
  due_date: string;
  amount: number;
  amount_formatted: string;
  service_fee: number;
  service_fee_formatted: string;
  total_due: number;
  total_due_formatted: string;
  amount_paid: number;
  amount_paid_formatted: string;
  balance: number;
  balance_formatted: string;
  status: string;
};

export type Order = {
  id: number;
  reference: string;
  status: string;
  amount: number;
  amount_formatted: string;
  agreed_price: number;
  agreed_price_formatted: string;
  service_fee: number;
  service_fee_formatted: string;
  amount_paid: number;
  amount_paid_formatted: string;
  balance: number;
  balance_formatted: string;
  total_due: number;
  total_due_formatted: string;
  notes: string | null;
  whatsapp_url?: string | null;
  instalments?: SaleInstalment[];
  property?: Listing | null;
  created_at: string;
};

export type RentCharge = {
  id: number;
  reference: string;
  type: string;
  status: string;
  status_label: string;
  amount: number;
  amount_formatted: string;
  service_fee: number;
  late_fee: number;
  amount_paid: number;
  balance: number;
  balance_formatted: string;
  total_due: number;
  total_due_formatted: string;
  due_date: string;
  period_start: string;
  period_end: string;
  paid_at: string | null;
};

export type Lease = {
  id: number;
  reference: string;
  status: string;
  status_label: string;
  start_date: string;
  end_date: string | null;
  next_due_date: string;
  rent_amount: number;
  rent_amount_formatted: string;
  billing_cycle: string;
  deposit_amount: number | null;
  deposit_amount_formatted: string;
  property?: Listing | null;
  unit?: PropertyUnit | null;
  payments?: RentCharge[];
};

export type AppNotification = {
  id: string;
  data: {
    title?: string;
    message?: string;
    body?: string;
    url?: string;
    [key: string]: unknown;
  };
  read_at: string | null;
  created_at: string;
};

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ApiError, assetUrl, BACKEND_ORIGIN } from "@/lib/api/client";
import {
  fetchListing,
  formatKobo,
  formatListingLocation,
  resolveListingCover,
  resolveListingGallery,
  resolveListingVideoUrl,
  sendInquiry,
} from "@/lib/api/listings";
import { applyForRental, placeOrder } from "@/lib/api/portal";
import type { Listing } from "@/lib/api/types";
import { openClientPortal, readSession } from "@/lib/account";
import PageBackLink from "@/components/PageBackLink";
import ViewFavouritesLink from "@/components/ViewFavouritesLink";

export default function PropertyDetailClient({ slug }: { slug: string }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currency, setCurrency] = useState<"NGN" | "USD">("NGN");
  const [activeImage, setActiveImage] = useState(0);

  // Inquiry form state
  const [name, setName] = useState(() => readSession()?.name ?? "");
  const [email, setEmail] = useState(() => readSession()?.email ?? "");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState("");
  const [inquiryError, setInquiryError] = useState("");

  // Authenticated client actions (apply for rent / place sale order)
  const [signedIn] = useState(() => Boolean(readSession()));
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [occupation, setOccupation] = useState("");
  const [applyMessage, setApplyMessage] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");
  const [orderWhatsappUrl, setOrderWhatsappUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchListing(slug, controller.signal)
      .then((data) => {
        setListing(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load property details."
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [slug]);

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing) return;
    setSubmitting(true);
    setInquiryError("");
    setInquirySuccess("");
    try {
      const res = await sendInquiry(listing.slug, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim(),
      });
      setInquirySuccess(
        res.message ?? "Your inquiry has been sent. Our team will reach out shortly."
      );
      setMessage("");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.errors)[0]?.[0];
        setInquiryError(firstField ?? err.message);
      } else {
        setInquiryError("Could not send inquiry. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing) return;
    setActionBusy(true);
    setActionError("");
    setActionSuccess("");
    try {
      const res = await applyForRental(listing.slug, {
        unit_id: selectedUnitId ? Number(selectedUnitId) : undefined,
        desired_start_date: startDate,
        occupation: occupation.trim() || undefined,
        message: applyMessage.trim() || undefined,
      });
      setActionSuccess(res.message);
      setApplyMessage("");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.errors)[0]?.[0];
        setActionError(firstField ?? err.message);
      } else {
        setActionError("Could not submit application.");
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handlePlaceOrder() {
    if (!listing) return;
    setActionBusy(true);
    setActionError("");
    setActionSuccess("");
    try {
      const res = await placeOrder(listing.slug);
      setActionSuccess(`${res.message} Reference: ${res.data.reference}`);
      setOrderWhatsappUrl(res.whatsapp_url ?? res.data.whatsapp_url ?? null);
    } catch (err: unknown) {
      setActionError(
        err instanceof ApiError ? err.message : "Could not place order."
      );
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] px-6 py-16 text-[#353A3D] md:px-12 lg:px-20">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="h-6 w-40 animate-pulse bg-[#E7E6E2]" />
          <div className="h-[440px] w-full animate-pulse bg-[#E7E6E2]" />
          <div className="grid gap-8 md:grid-cols-3">
            <div className="h-64 animate-pulse bg-[#E7E6E2] md:col-span-2" />
            <div className="h-64 animate-pulse bg-[#E7E6E2]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] px-6 py-24 text-center text-[#353A3D]">
        <div className="mx-auto max-w-xl border border-[#E7E6E2] bg-white p-12">
          <p className="text-xs uppercase tracking-[0.28em] text-[#A58D70]">Property</p>
          <h1 className="mt-4 font-serif text-3xl">We couldn&apos;t load this listing.</h1>
          <p className="mt-3 text-sm text-[#858581]">{error || "Listing not found."}</p>
          <Link
            href="/Properties"
            className="mt-8 inline-block bg-[#353A3D] px-7 py-3 text-xs uppercase tracking-widest text-white hover:bg-[#A58D70]"
          >
            ← Back to Properties
          </Link>
        </div>
      </main>
    );
  }

  const displayImages = resolveListingGallery(listing);
  const heroImage = displayImages[activeImage] ?? displayImages[0] ?? null;
  const videoUrl = resolveListingVideoUrl(listing);
  const embedUrl = listing.video?.embed_url ?? null;
  const location = formatListingLocation(listing);
  const fees = listing.fees;
  const feeEntries = [
    { label: "Service Charge", value: fees?.service_charge },
    { label: "Caution Deposit", value: fees?.caution_deposit },
    { label: "Agency Fee", value: fees?.agency_fee },
    { label: "Legal Fee", value: fees?.legal_fee },
  ].filter((item): item is { label: string; value: number } => Boolean(item.value));

  return (
    <main className="min-h-screen bg-[#FAF9F6] pb-24 text-[#353A3D]">
      {/* TOP BAR */}
      <div className="border-b border-[#E7E6E2] bg-white px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <PageBackLink href="/Properties" label="Back to Properties" />

          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <ViewFavouritesLink />
          <div className="flex items-center gap-2 border border-[#E7E6E2] bg-[#FAF9F6] p-1">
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
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 pt-10 md:px-12 lg:px-20">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E7E6E2] pb-8 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="bg-[#353A3D] px-3 py-1 text-[10px] uppercase tracking-wider text-white">
                {listing.listing_type === "rent" ? "For Rent" : "For Sale"}
              </span>
              <span className="border border-[#A58D70] px-3 py-1 text-[10px] uppercase tracking-wider text-[#A58D70]">
                {listing.property_type_label || listing.property_type}
              </span>
              <span className="bg-[#F0EFEB] px-3 py-1 text-[10px] uppercase tracking-wider text-[#353A3D]">
                {listing.status_label}
              </span>
              {listing.is_featured && (
                <span className="bg-[#A58D70] px-3 py-1 text-[10px] uppercase tracking-wider text-white">
                  Featured
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl leading-tight md:text-5xl">
              {listing.title}
            </h1>

            <p className="mt-3 text-sm text-[#858581]">
              {location}
              {listing.lga ? ` · ${listing.lga} LGA` : ""}
            </p>
          </div>

          <div className="lg:text-right">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#858581]">
              {listing.listing_type === "rent" ? "Rent" : "Asking Price"}
            </p>
            <p className="mt-1 font-serif text-3xl md:text-4xl">
              {listing.price_is_from ? "From " : ""}
              {currency === "NGN" && listing.price_formatted
                ? listing.price_formatted
                : formatKobo(listing.price, currency)}
              {listing.billing_cycle ? (
                <span className="ml-1 font-sans text-sm text-[#858581]">
                  /{listing.billing_cycle === "annually" ? "yr" : listing.billing_cycle}
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {/* GALLERY */}
        <section className="mt-8">
          <div className="relative h-[320px] overflow-hidden border border-[#E7E6E2] bg-[#EAE8E2] sm:h-[460px]">
            {heroImage ? (
              <img
                src={heroImage}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#858581]">
                No image uploaded in backend
              </div>
            )}
          </div>

          {displayImages.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
              {displayImages.map((imgUrl, index) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`h-20 w-28 shrink-0 overflow-hidden border-2 transition ${
                    index === activeImage ? "border-[#A58D70]" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={assetUrl(listing.gallery?.[index]?.thumbnail_url) ?? imgUrl}
                    alt={`${listing.title} photo ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* MAIN CONTENT + INQUIRY */}
        <div className="mt-12 grid gap-12 lg:grid-cols-3">
          <div className="space-y-10 lg:col-span-2">
            {/* SPECS */}
            <div className="grid grid-cols-2 gap-4 border border-[#E7E6E2] bg-white p-6 sm:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#858581]">Bedrooms</p>
                <p className="mt-1 font-serif text-2xl">{listing.bedrooms ?? "—"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#858581]">Bathrooms</p>
                <p className="mt-1 font-serif text-2xl">{listing.bathrooms ?? "—"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#858581]">Size</p>
                <p className="mt-1 font-serif text-2xl">
                  {listing.size_sqm ? `${listing.size_sqm.toLocaleString()} m²` : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#858581]">Units</p>
                <p className="mt-1 font-serif text-2xl">
                  {listing.units_count && listing.units_count > 0
                    ? `${listing.available_units_count ?? listing.units_count}/${listing.units_count} avail`
                    : "Single"}
                </p>
              </div>
            </div>

            {/* DESCRIPTION */}
            {listing.description && (
              <section>
                <h2 className="font-serif text-2xl">About this property</h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#5E6265]">
                  {listing.description}
                </p>
              </section>
            )}

            {/* FEES */}
            {feeEntries.length > 0 && (
              <section>
                <h2 className="font-serif text-2xl">Fee breakdown</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {feeEntries.map((fee) => (
                    <div
                      key={fee.label}
                      className="flex items-center justify-between border border-[#E7E6E2] bg-white px-5 py-4"
                    >
                      <span className="text-xs text-[#858581]">{fee.label}</span>
                      <span className="font-serif text-lg">
                        {formatKobo(fee.value, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* UNITS */}
            {listing.units && listing.units.length > 0 && (
              <section>
                <h2 className="font-serif text-2xl">Available &amp; Listed Units</h2>
                <div className="mt-4 divide-y divide-[#E7E6E2] border border-[#E7E6E2] bg-white">
                  {listing.units.map((unit) => (
                    <div
                      key={unit.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div>
                        <p className="font-medium text-sm">{unit.name}</p>
                        <p className="mt-1 text-xs text-[#858581]">
                          {[
                            unit.bedrooms ? `${unit.bedrooms} Beds` : null,
                            unit.bathrooms ? `${unit.bathrooms} Baths` : null,
                            unit.size_sqm ? `${unit.size_sqm} m²` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Standard unit"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-serif text-lg">
                          {currency === "NGN" && unit.price_formatted
                            ? unit.price_formatted
                            : formatKobo(unit.price, currency)}
                        </p>
                        <span
                          className={`mt-1 inline-block px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${
                            unit.status === "available"
                              ? "bg-[#353A3D] text-white"
                              : "bg-[#F0EFEB] text-[#858581]"
                          }`}
                        >
                          {unit.status_label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* AMENITIES */}
            {listing.amenities && listing.amenities.length > 0 && (
              <section>
                <h2 className="font-serif text-2xl">Amenities</h2>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {listing.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="border border-[#E7E6E2] bg-white px-4 py-2 text-xs text-[#353A3D]"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* VIDEO TOUR */}
            {(videoUrl || embedUrl) && (
              <section>
                <h2 className="font-serif text-2xl">Video tour</h2>
                <div className="mt-4 overflow-hidden border border-[#E7E6E2] bg-black">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={`${listing.title} video tour`}
                      className="aspect-video w-full"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={videoUrl ?? undefined}
                      poster={heroImage ?? undefined}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-video w-full object-cover"
                    />
                  )}
                </div>
              </section>
            )}

            {/* MAP */}
            {(listing.maps_embed_url || listing.maps_url) && (
              <section>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-serif text-2xl">Location</h2>
                  {listing.maps_url && (
                    <a
                      href={listing.maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#A58D70] underline underline-offset-4"
                    >
                      Open in Google Maps ↗
                    </a>
                  )}
                </div>
                {listing.maps_embed_url && (
                  <div className="mt-4 overflow-hidden border border-[#E7E6E2] bg-white">
                    <iframe
                      src={listing.maps_embed_url}
                      title={`Map for ${listing.title}`}
                      className="h-72 w-full border-0"
                      loading="lazy"
                    />
                  </div>
                )}
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR: AGENT + APPLY / ORDER + INQUIRY FORM */}
          <aside className="space-y-6">
            {listing.status === "available" && (
              <div className="border border-[#A58D70]/50 bg-white p-6">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70]">
                  {listing.listing_type === "rent" ? "Rental Application" : "Purchase Order"}
                </p>
                <h2 className="mt-2 font-serif text-2xl">
                  {listing.listing_type === "rent"
                    ? "Apply for this property"
                    : "Reserve / Place Order"}
                </h2>

                {!signedIn ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-xs leading-relaxed text-[#77736E]">
                      Sign in to your JIDO account to{" "}
                      {listing.listing_type === "rent"
                        ? "submit a rental application and track approval."
                        : "place a purchase order and manage payments."}
                    </p>
                    <Link
                      href="/Auth/login"
                      className="block w-full bg-[#353A3D] py-3.5 text-center text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-[#A58D70]"
                    >
                      Sign In to Continue
                    </Link>
                  </div>
                ) : listing.listing_type === "rent" ? (
                  <form onSubmit={submitApplication} className="mt-4 space-y-3.5">
                    {(() => {
                      const availableUnits = (listing.units ?? []).filter(
                        (u) => u.status === "available"
                      );
                      if (availableUnits.length <= 1) return null;
                      return (
                        <div>
                          <label htmlFor="app-unit" className="mb-1.5 block text-xs text-[#858581]">
                            Select Unit
                          </label>
                          <select
                            id="app-unit"
                            required
                            value={selectedUnitId}
                            onChange={(e) => setSelectedUnitId(e.target.value)}
                            className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                          >
                            <option value="">Choose a unit...</option>
                            {availableUnits.map((unit) => (
                              <option key={unit.id} value={unit.id}>
                                {unit.name} ({unit.price_formatted})
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })()}

                    <div>
                      <label htmlFor="app-date" className="mb-1.5 block text-xs text-[#858581]">
                        Desired Move-in Date
                      </label>
                      <input
                        id="app-date"
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                      />
                    </div>

                    <div>
                      <label htmlFor="app-occupation" className="mb-1.5 block text-xs text-[#858581]">
                        Occupation (optional)
                      </label>
                      <input
                        id="app-occupation"
                        type="text"
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        placeholder="e.g. Software Engineer"
                        className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                      />
                    </div>

                    <div>
                      <label htmlFor="app-msg" className="mb-1.5 block text-xs text-[#858581]">
                        Note (optional)
                      </label>
                      <textarea
                        id="app-msg"
                        rows={2}
                        value={applyMessage}
                        onChange={(e) => setApplyMessage(e.target.value)}
                        placeholder="Tell us about your move-in timeline..."
                        className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                      />
                    </div>

                    {actionError && <p className="text-xs text-red-700">{actionError}</p>}
                    {actionSuccess && (
                      <div className="space-y-2 text-xs text-[#6B5B45]">
                        <p>{actionSuccess}</p>
                        <button
                          type="button"
                          onClick={() => openClientPortal()}
                          className="inline-block underline underline-offset-4"
                        >
                          View in Client Portal →
                        </button>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={actionBusy}
                      className="w-full bg-[#A58D70] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-[#353A3D] disabled:opacity-50"
                    >
                      {actionBusy ? "Submitting..." : "Submit Application"}
                    </button>
                  </form>
                ) : (
                  <div className="mt-4 space-y-4">
                    <p className="text-xs leading-relaxed text-[#77736E]">
                      Place an order to lock in this property and receive payment &amp; closing instructions.
                    </p>
                    {actionError && <p className="text-xs text-red-700">{actionError}</p>}
                    {actionSuccess && (
                      <div className="space-y-2 text-xs text-[#6B5B45]">
                        <p>{actionSuccess}</p>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => openClientPortal()}
                            className="underline underline-offset-4"
                          >
                            View Order in Portal →
                          </button>
                          {orderWhatsappUrl && (
                            <a
                              href={orderWhatsappUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="underline underline-offset-4"
                            >
                              Chat on WhatsApp ↗
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handlePlaceOrder}
                      className="w-full bg-[#A58D70] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-[#353A3D] disabled:opacity-50"
                    >
                      {actionBusy ? "Placing Order..." : "Place Purchase Order"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {(listing.agent || listing.landlord) && (
              <div className="border border-[#E7E6E2] bg-white p-6">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70]">
                  Listed By
                </p>
                {listing.agent && (
                  <p className="mt-2 font-serif text-xl">{listing.agent.name}</p>
                )}
                {listing.landlord && (
                  <p className="mt-1 text-xs text-[#858581]">
                    Owner: {listing.landlord.name}
                  </p>
                )}
              </div>
            )}

            <div className="border border-[#E7E6E2] bg-white p-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#A58D70]">
                Inquire
              </p>
              <h2 className="mt-2 font-serif text-2xl">Request details or viewing</h2>

              <form onSubmit={submitInquiry} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="inq-name" className="mb-1.5 block text-xs text-[#858581]">
                    Full Name
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                  />
                </div>

                <div>
                  <label htmlFor="inq-email" className="mb-1.5 block text-xs text-[#858581]">
                    Email Address
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                  />
                </div>

                <div>
                  <label htmlFor="inq-phone" className="mb-1.5 block text-xs text-[#858581]">
                    Phone (optional)
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234..."
                    className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                  />
                </div>

                <div>
                  <label htmlFor="inq-message" className="mb-1.5 block text-xs text-[#858581]">
                    Message
                  </label>
                  <textarea
                    id="inq-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="I would like to schedule an inspection for this property."
                    className="w-full border border-[#E7E6E2] bg-[#FAF9F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#A58D70]"
                  />
                </div>

                {inquiryError && (
                  <p className="text-xs text-red-700">{inquiryError}</p>
                )}
                {inquirySuccess && (
                  <p className="text-xs text-[#6B5B45]">{inquirySuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#353A3D] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-[#A58D70] disabled:opacity-50"
                >
                  {submitting ? "Sending..." : "Send Inquiry"}
                </button>
              </form>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
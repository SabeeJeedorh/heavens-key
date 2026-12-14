import type { Metadata } from "next";
import Link from "next/link";
import PageBackLink from "@/components/PageBackLink";

export const metadata: Metadata = {
  title: "Terms of Service | JIDO",
  description: "The terms for using the JIDO property site and creating an account.",
};

const sections = [
  {
    title: "Using JIDO",
    body: [
      "JIDO lets you browse property listings, search by place and price, and create an account on this browser. By using the site, or by ticking the agreement on the sign-up form, you accept these terms.",
      "You must be able to enter a contract to create an account. Do not use the site if you do not agree to these terms.",
    ],
  },
  {
    title: "Accounts",
    body: [
      "You are responsible for the name, email, phone number and password you submit. Keep your password to yourself.",
      "Your account is stored on the device and browser where you created it. It will not follow you to another browser automatically.",
      "You can sign out from the landing page. Signing out ends the session on that device. The saved account remains until you clear the site’s data in the browser.",
    ],
  },
  {
    title: "Listings",
    body: [
      "Property names, prices, locations and descriptions are shown so you can explore what is available. A listing is not an offer that JIDO is bound to complete, and it is not a valuation, survey or legal advice.",
      "Details can change. Confirm price, availability and any other fact that matters to you before you rely on it.",
      "Booking a viewing or contacting JIDO starts a conversation. It does not reserve a property.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      "Do not misuse the site. That includes trying to break it, scraping it in a way that disrupts it, creating an account with someone else’s details, or using it for anything unlawful.",
      "We may refuse or end access when use of the site breaks these terms.",
    ],
  },
  {
    title: "The site as it is",
    body: [
      "JIDO is provided as it is available. We work to keep it useful, and we do not promise that every page, listing or email will be free of interruption or error.",
      "To the extent the law allows, JIDO is not liable for decisions you make from listings on the site, or for loss caused by a browser clearing saved account data.",
    ],
  },
  {
    title: "Changes",
    body: [
      "These terms can be updated. The date at the top of this page will change when they are. Continuing to use JIDO after an update means you accept the current terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#353A3D]">
      <header className="bg-[#353A3D] px-6 py-5 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <img src="/images/jido-nav.png" alt="JIDO" className="h-10 w-auto" />
          </Link>
          <PageBackLink
            href="/Auth/register"
            label="Back to sign up"
            className="text-[#E7D3B0] hover:text-white"
          />
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-6 py-16 md:px-12 md:py-20 lg:px-0">
        <p className="mb-6 text-xs uppercase tracking-[0.3em] text-[#A58D70]">
          JIDO
        </p>
        <h1 className="font-serif text-5xl leading-[1.05] md:text-6xl">
          Terms of Service
        </h1>
        <p className="mt-6 text-sm text-[#777774]">Last updated 23 November 2026</p>
        <p className="mt-8 max-w-2xl text-base leading-8 text-[#777774] md:text-lg">
          These terms cover your use of the JIDO website and the account you
          create when you sign up.
        </p>

        <div className="mt-14 space-y-12">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-serif text-3xl">{section.title}</h2>
              <div className="mt-4 space-y-4 text-base leading-8 text-[#555854]">
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-16 border-t border-[#E7D3B0] pt-8 text-sm leading-7 text-[#777774]">
          See also the{" "}
          <Link href="/privacy" className="text-[#A58D70] underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </article>
    </main>
  );
}

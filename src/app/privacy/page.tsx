import type { Metadata } from "next";
import Link from "next/link";
import PageBackLink from "@/components/PageBackLink";

export const metadata: Metadata = {
  title: "Privacy Policy | JIDO",
  description: "How JIDO handles the information you share when you use the site.",
};

const sections = [
  {
    title: "Who we are",
    body: [
      "JIDO is a property discovery site. This policy explains what information the site uses and where it stays.",
      "Questions about privacy can be sent to sabbeajeedorh@gmail.com.",
    ],
  },
  {
    title: "Information you give us",
    body: [
      "When you create an account, you provide your name, email address, phone number and a password. The password is stored only as a hash. The readable password is not kept.",
      "When you sign in, this browser keeps a session with your name and email so the site can greet you and show that you are signed in.",
      "If you contact JIDO by email, we receive whatever you include in that message.",
    ],
  },
  {
    title: "Where that information lives",
    body: [
      "Account details and your signed-in session are saved in this browser’s local storage, on the device you used. Clearing the site’s data in your browser removes them from that device.",
      "JIDO does not run a separate account database. Signing in on another browser or device requires an account on that browser.",
      "When the site sends an account email, your email address is passed to the mail service used to deliver that message.",
    ],
  },
  {
    title: "How the information is used",
    body: [
      "We use it to create your account, sign you in, greet you by name, and send account messages such as a notice when an email is not registered.",
      "Property search choices stay in the page while you are using it. They are not added to an advertising profile.",
      "We do not sell your information.",
    ],
  },
  {
    title: "How long it is kept",
    body: [
      "Account details stay in local storage until you remove them, or until you clear this site’s data in the browser.",
      "Signing out removes the session on this device. It does not delete the saved account. You can still sign in again on this browser.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can sign out at any time from the landing page. You can also clear JIDO’s local storage in your browser settings.",
      "To ask about the information stored for your account, email sabbeajeedorh@gmail.com.",
    ],
  },
];

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-6 text-sm text-[#777774]">Last updated 23 November 2026</p>
        <p className="mt-8 max-w-2xl text-base leading-8 text-[#777774] md:text-lg">
          This page describes how JIDO handles the details you share when you
          create an account or use the site.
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
          <Link href="/terms" className="text-[#A58D70] underline underline-offset-4">
            Terms of Service
          </Link>
          .
        </p>
      </article>
    </main>
  );
}

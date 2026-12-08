import { Suspense } from "react";
import PropertyDetailClient from "./PropertyDetailClient";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function PropertyDetailFallback() {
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

async function PropertyDetailContent({ params }: PageProps) {
  const { slug } = await params;
  return <PropertyDetailClient slug={slug} />;
}

export default function PropertyDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PropertyDetailFallback />}>
      <PropertyDetailContent params={params} />
    </Suspense>
  );
}
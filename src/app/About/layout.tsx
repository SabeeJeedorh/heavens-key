import MarketingPageLayout from "@/components/MarketingPageLayout";

export default function AboutLayout({ children }: LayoutProps<"/About">) {
  return <MarketingPageLayout>{children}</MarketingPageLayout>;
}
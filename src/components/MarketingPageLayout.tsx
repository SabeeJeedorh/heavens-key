import type { ReactNode } from "react";

export default function MarketingPageLayout({ children }: { children: ReactNode }) {
  return <div className="marketing-page">{children}</div>;
}
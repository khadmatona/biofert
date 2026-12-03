import type { Metadata } from "next";
import { CycleCareLanding } from "@/components/landing/CycleCareLanding";
import { cyclecareImages, cyclecareV2HeaderPrice, cyclecareV2Offers } from "@/lib/landing/cyclecare";

export const metadata: Metadata = {
  title: "Biofert CycleCare",
  description: "Biofert CycleCare — الدفع عند الاستلام، توصيل مجاني لجميع مدن المغرب.",
  alternates: { canonical: "/lp/cyclecare-v2" },
  openGraph: {
    title: "Biofert CycleCare",
    images: [{ url: cyclecareImages.hero }],
    locale: "ar_MA",
    type: "website",
  },
};

/** V2 price test of the CycleCare landing: 99 / 180 / 250 MAD. */
export default function CycleCareV2LandingPage() {
  return <CycleCareLanding offers={cyclecareV2Offers} headerPrice={cyclecareV2HeaderPrice} />;
}

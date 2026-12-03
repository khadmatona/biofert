/**
 * Display data for the CycleCare ad landing page (/lp/cyclecare).
 *
 * Prices here are DISPLAY ONLY. What the customer is actually charged is
 * decided server-side by backend/src/modules/orders/landing-offers.ts —
 * keep `price` below in sync with `total` there when changing an offer.
 */

/**
 * Landing visuals. Currently served from the original Vercel build of this
 * page (and optimized/cached by next/image). To self-host, drop the files
 * in public/lp/cyclecare/ and set this to "/lp/cyclecare".
 */
export const CYCLECARE_IMAGE_BASE = "https://biodfert.vercel.app/images";

export const cyclecareImages = {
  hero: `${CYCLECARE_IMAGE_BASE}/1.webp`,
  bottle: `${CYCLECARE_IMAGE_BASE}/biofert-cyclecare.jpeg`,
  sections: [2, 3, 4, 5, 6].map((n) => `${CYCLECARE_IMAGE_BASE}/${n}.webp`),
};

export interface CyclecareOffer {
  /** Must match a key of LANDING_OFFERS in the backend. */
  id: string;
  badge: string;
  quantity: number;
  title: string;
  subtitle?: string;
  price: number;
  compareAt: number;
}

export const cyclecareOffers: CyclecareOffer[] = [
  {
    id: "cyclecare-1",
    badge: "العرض التجريبي",
    quantity: 1,
    title: "قَرعة واحدة (30 حبة)",
    price: 199,
    compareAt: 299,
  },
  {
    id: "cyclecare-3",
    badge: "الأكثر طلباً",
    quantity: 3,
    title: "شري 2 قراعي وخذي قَرعة مجاناً",
    subtitle: "(المجموع: 3 قراعي)",
    price: 399,
    compareAt: 597,
  },
  {
    id: "cyclecare-5",
    badge: "الأكثر توفيراً",
    quantity: 5,
    title: "شري 3 قراعي وخذي جوج قراعي مجاناً",
    subtitle: "(المجموع: 5 قراعي)",
    price: 549,
    compareAt: 995,
  },
];

export interface CyclecareHeaderPrice {
  price: number;
  compareAt: number;
  discountLabel: string;
}

export const cyclecareHeaderPrice: CyclecareHeaderPrice = {
  price: 199,
  compareAt: 349,
  discountLabel: "-43%",
};

/**
 * V2 price test (/lp/cyclecare-v2): 1 box 99, 2 boxes 180, 3 boxes 250.
 * Orders go to the "CycleCare V2" Shopify product (handle cyclecare-v2) —
 * see the cyclecare-v2-* entries in the backend's landing-offers.ts.
 */
export const cyclecareV2Offers: CyclecareOffer[] = [
  {
    id: "cyclecare-v2-1",
    badge: "العرض التجريبي",
    quantity: 1,
    title: "قَرعة واحدة (30 حبة)",
    price: 99,
    compareAt: 299,
  },
  {
    id: "cyclecare-v2-2",
    badge: "الأكثر طلباً",
    quantity: 2,
    title: "جوج قراعي (60 حبة)",
    price: 180,
    compareAt: 598,
  },
  {
    id: "cyclecare-v2-3",
    badge: "الأكثر توفيراً",
    quantity: 3,
    title: "3 قراعي (90 حبة)",
    price: 250,
    compareAt: 897,
  },
];

export const cyclecareV2HeaderPrice: CyclecareHeaderPrice = {
  price: 99,
  compareAt: 299,
  discountLabel: "-67%",
};

export function formatMad(amount: number): string {
  return `MAD${amount.toFixed(2)}`;
}

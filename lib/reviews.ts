export const MAX_REVIEWS = 8;

export type ReviewStatus = "published" | "pending" | "draft";

export type Review = {
  id: string;
  productSlug: "coq10" | "testosterone-booster-plus" | string;
  author: string;
  initials: string;
  rating: 1 | 2 | 3 | 4 | 5;
  relativeTime: string;
  body: string;
  helpful: number;
  status?: ReviewStatus;
};

export const REVIEWS: Review[] = [
  {
    id: "1",
    productSlug: "coq10",
    author: "Chinedu O.",
    initials: "C",
    rating: 5,
    relativeTime: "3 months ago",
    body: "Two months on 200mg CoQ10 and I feel the difference. Less tired, better energy for my family and most importantly my wifey.",
    helpful: 42,
  },
  {
    id: "2",
    productSlug: "coq10",
    author: "Adaeze M.",
    initials: "A",
    rating: 5,
    relativeTime: "5 months ago",
    body: "Nothing like having a boost of steady energy, I feel less tired. My morning CoQ10 is now non-negotiable.",
    helpful: 18,
  },
  {
    id: "3",
    productSlug: "testosterone-booster-plus",
    author: "Tunde R.",
    initials: "T",
    rating: 5,
    relativeTime: "2 months ago",
    body: "Wanted herbs before anything stronger. Training feels steadier and I’m sleeping better.",
    helpful: 31,
  },
  {
    id: "4",
    productSlug: "testosterone-booster-plus",
    author: "Emeka K.",
    initials: "E",
    rating: 5,
    relativeTime: "1 month ago",
    body: "Been on it about a month now. Mornings feel stronger and I’m not dragging after work anymore. Even ordered another bottle for my brother.",
    helpful: 12,
  },
  {
    id: "5",
    productSlug: "coq10",
    author: "Funke A.",
    initials: "F",
    rating: 5,
    relativeTime: "6 weeks ago",
    body: "My 9-5 job was draining me. I felt drained most times. I highly recommend using CoQ10.",
    helpful: 27,
  },
  {
    id: "6",
    productSlug: "testosterone-booster-plus",
    author: "Ibrahim S.",
    initials: "I",
    rating: 5,
    relativeTime: "4 months ago",
    body: "Stress stress stress, we are always going through one thing or the other. But now I sleep more and drink water; the supplement helped.",
    helpful: 56,
  },
];

export function reviewsForProduct(slug: string): Review[] {
  return REVIEWS.filter((r) => r.productSlug === slug);
}

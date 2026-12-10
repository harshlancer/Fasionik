export type ProductReview = {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  city: string;
  rating: number;
  comment: string;
  verifiedBuyer: boolean;
  createdAt: string;
};

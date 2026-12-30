export interface ProductType {
  _id?: string;
  name: string;
  slug?: string;
  category: string;
  brand: string;
  colors: string[];
  sizes?: string[];
  description: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  images: string[];
  imageAssets?: { url: string; publicId: string }[];
  isTrending?: boolean;
  createdAt?: string;
}

export type ViewMode = "grid" | "table";

export type StockFilterType = "All" | "In Stock" | "Low Stock" | "Out of Stock";

export interface ToastType {
  message: string;
  type: "success" | "error";
}

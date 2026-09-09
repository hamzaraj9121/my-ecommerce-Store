import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongoDB";
import Product from "@/models/product";
import ProductGallery from "@/components/desktop/productGallery";

interface ProductType {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  fabric: string;
  stock: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
}

async function getProduct(slug: string): Promise<ProductType | null> {
  await connectDB();

  const product = await Product.findOne({ slug }).lean();

  if (!product) {
    return null;
  }

  return JSON.parse(JSON.stringify(product));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await getProduct(slug);

  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-white">
      <ProductGallery product={product} />
    </main>
  );
}
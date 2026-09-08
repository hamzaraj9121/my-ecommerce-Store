import { notFound } from "next/navigation";
import Product from "@/models/product";
import { connectDB } from "@/lib/mongoDB";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  await connectDB();
  const product = await Product.findOne({ slug }).lean();

  if (!product) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl p-6">
      <div className="grid gap-8 md:grid-cols-2">
        <img
          src={product.images[0] || "/placeholder.jpg"}
          alt={product.name}
          className="aspect-square w-full object-cover"
        />
        <section className="space-y-4">
          <p className="text-sm text-slate-500">{product.category}</p>
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p>{product.description}</p>
          <p className="text-2xl font-semibold">
            ${(product.discountPrice ?? product.price).toFixed(2)}
          </p>
          <p>Stock: {product.stock}</p>
        </section>
      </div>
    </main>
  );
}
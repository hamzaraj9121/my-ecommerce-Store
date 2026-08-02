import ProductCard from "./ProductCard";

const products = [
  {
    id: 1,
    name: "Premium T-Shirt",
    price: "$39.99",
    image: "/products/p1.jpg",
  },
  {
    id: 2,
    name: "Casual Hoodie",
    price: "$59.99",
    image: "/products/p2.jpg",
  },
  {
    id: 3,
    name: "Denim Jacket",
    price: "$79.99",
    image: "/products/p3.jpg",
  },
  {
    id: 4,
    name: "Slim Fit Jeans",
    price: "$49.99",
    image: "/products/p4.jpg",
  },
  {
    id: 5,
    name: "Sneakers",
    price: "$89.99",
    image: "/products/p5.jpg",
  },
];

export default function ProductSection() {
  return (
    <section className="max-w-7xl mx-auto py-16 px-5">
      <div className="mb-8">
        <p className="uppercase tracking-widest text-sm text-gray-500">
          Our Collection
        </p>

        <h2 className="text-4xl font-bold mt-2">
          Featured Products
        </h2>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
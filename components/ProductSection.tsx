import ProductCard from "./ProductCard";

const products = [
  {
    id: 1,
    name: "Royal Cashmere Shawl",
    price: "$39.99",
    image: "/products/best-seller-shawl-2.jpg",
  },
  {
    id: 2,
    name: "Elegant Embroidered Shawl",
    price: "$59.99",
    image: "/products/best-seller-shawl-4.jpg",
  },
  {
    id: 3,
    name: "Luxury Pashmina Shawl",
    price: "$79.99",
    image: "/products/best-seller-shawl.jpg",
  },
  {
    id: 4,
    name: "Classic Winter Wrap",
    price: "$49.99",
    image: "/products/shawl.jpg",
  },
 
  {
    id: 5,
    name: "Classic Winter Wrap",
    price: "$89.99",
    image: "/products/best-seller-shawl3.jpg",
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

      <div className="flex gap-6 overflow-x-auto pb-4 list-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
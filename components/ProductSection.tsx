import ProductCard from "./ProductCard";

const products = [
  {
    id: 1,
    name: "Royal Cashmere Shawl",
    price: "Rs.13,835.99 PKR",
    oldPrice: "Rs.33,209.99 PKR",
    image: "/products/best-seller-shawl-2.jpg",
    description:
      "A soft, lightweight wrap crafted for everyday elegance with a rich texture and timeless finish.",
  },
  {
    id: 2,
    name: "Elegant Embroideris",
    price: "Rs.13,835.99 PKR",
    oldPrice: "Rs.33,209.99 PKR",
    image: "/products/best-seller-shawl-4.jpg",
    description:
      "Delicate embroidery and premium fabric bring a refined touch to this statement shawl.",
  },
  {
    id: 3,
    name: "Luxury Pashmina Shawl",
    price: "Rs.13,835.99 PKR",
    oldPrice: "Rs.33,209.99 PKR",
    image: "/products/best-seller-shawl.jpg",
    description:
      "Experience plush comfort and elevated style with this luxurious pashmina layering piece.",
  },
  {
    id: 4,
    name: "Classic Winter Wrap",
    price: "Rs.13,835.99 PKR",
    oldPrice: "Rs.33,209.99 PKR",
    image: "/products/shawl.jpg",
    description:
      "A versatile winter essential designed to keep you warm without compromising on style.",
  },
  {
    id: 5,
    name: "Classic Winter Wrap",
    price: "Rs.13,835.99 PKR",
    oldPrice: "Rs.33,209.99 PKR",
    image: "/products/best-seller-shawl3.jpg",
    description:
      "An elevated wrap with a smooth drape and premium feel perfect for cold evenings.",
  },
];

export default function ProductSection() {
  return (
    <section className="max-w-7xl bg-white mx-auto py-14 px-5">
      <div className="mb-8 text-center">
        <p className="uppercase tracking-widest text-sm font-sans text-gray-500">
          Our Collection
        </p>

        <h2 className="text-2xl font-sans mt-2">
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
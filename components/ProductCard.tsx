import Image from "next/image";

interface Product {
  id: number;
  name: string;
  price: string;
  image: string;
}

export default function ProductCard({ product }: { product: Product }) {
  return (
    <div className="min-w-[260px] bg-white rounded-lg shadow hover:shadow-xl transition duration-300">
      <div className="relative h-80 overflow-hidden">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover hover:scale-105 transition duration-500"
        />
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-lg">{product.name}</h3>

        <div className="flex items-center text-yellow-500 mt-2">
          ★★★★★
          <span className="text-gray-500 text-sm ml-2">(45)</span>
        </div>

        <p className="text-xl font-bold mt-3">{product.price}</p>
      </div>
    </div>
  );
}
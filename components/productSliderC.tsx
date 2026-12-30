interface Product {
  id: string;
  name: string;
  slug: string;
  image: string;
  sizes: string[];
  colors: string[];
  stock: number;
  price: number;
}

interface ProductInfoProps {
  adTitle: string;
  product: Product;
  onAddToCart: () => void;
}

export default function ProductInfo({
  adTitle,
  product,
  onAddToCart,
}: ProductInfoProps) {
  return (
    <div
      className="
        absolute
        bottom-3
        left-3
        right-3
        z-10
        flex
        items-center
        gap-2
        rounded-md
        bg-white/95
        backdrop-blur-sm
        p-2
        shadow-lg
      "
    >

      {/* PRODUCT IMAGE */}
      <img
        src={product.image}
        alt={product.name}
        className="
          w-12
          h-12
          md:w-14
          md:h-14
          flex-shrink-0
          object-cover
          rounded-sm
        "
      />


      {/* NAME + BUTTON */}
      <div className="min-w-0 flex-1">

        <p
          className="
            text-[11px]
            md:text-sm
            font-medium
            text-gray-900
            truncate
          "
        >
          {adTitle}
        </p>

        <button
          type="button"
          disabled={product.sizes.length === 0 && product.colors.length === 0 && product.stock < 1}
          onClick={(event) => {
            event.stopPropagation();
            onAddToCart();
          }}
          className="
            mt-1
            w-full
            h-6
            md:h-7
            rounded
            bg-black
            text-white
            text-[10px]
            md:text-xs
            font-medium
            hover:bg-gray-800
            transition
            disabled:cursor-not-allowed
            disabled:bg-gray-400
          "
        >
          {product.sizes.length > 0 || product.colors.length > 0
            ? "View Product"
            : product.stock > 0
              ? "Add To Cart"
              : "Out Of Stock"}
        </button>

      </div>

    </div>
  );
}
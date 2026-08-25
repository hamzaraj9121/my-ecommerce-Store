interface ProductInfoProps {
  product: Product;
  onAddToCart: () => void;
}
interface Product {
  id: number;
  title: string;
  video: string;
  image: string;
}


export default function ProductInfo({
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
        alt={product.title}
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
          {product.title}
        </p>

        <button
          type="button"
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
          "
        >
          Add To Cart
        </button>

      </div>

    </div>
  );
}
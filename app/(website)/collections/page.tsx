import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/footer";
import CollectionProductListing, {
  CollectionBanner,
  FeaturedCollections,
} from "@/components/CollectionProductListing";
import {
  getProductCatalogFilters,
  getProductCatalogPage,
} from "@/lib/productCatalog";

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const search = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === "string") query.set(key, value);
  }

  const filters = getProductCatalogFilters(query);
  const catalog = await getProductCatalogPage(filters, undefined, true);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-white pt-20">
        <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-10">
          <nav aria-label="Breadcrumb" className="text-xs text-stone-500 sm:text-sm">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-stone-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-stone-900">
                Winter Collection
              </li>
            </ol>
          </nav>
        </div>

        <CollectionBanner />
        <FeaturedCollections />
        <CollectionProductListing
          initialProducts={catalog.products}
          initialTotal={catalog.total}
          initialCursor={catalog.nextCursor}
          initialHasMore={catalog.hasMore}
          categories={catalog.categories}
          sizes={catalog.sizes}
          initialFilters={filters}
        />
      </main>
      <Footer />
    </>
  );
}

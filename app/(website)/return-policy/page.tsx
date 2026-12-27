import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/footer";
import Header from "@/components/Header";
import {
  RETURN_POLICY_SECTIONS,
  RETURN_WINDOW_DAYS,
  STORE_CONTACT,
} from "@/lib/store/policies";

export const metadata: Metadata = {
  title: "Returns and Exchanges | CLOTHIX",
  description: "CLOTHIX return and exchange policy.",
};

export default function ReturnPolicyPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#faf9f7] px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
            CLOTHIX
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-gray-900 sm:text-4xl">
            Returns and exchanges
          </h1>
          <p className="mt-4 text-sm leading-6 text-gray-600">
            Request a return or exchange within {RETURN_WINDOW_DAYS} days of
            delivery.
          </p>

          <div className="mt-8 space-y-5">
            {RETURN_POLICY_SECTIONS.map((section) => (
              <section
                key={section.title}
                className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7"
              >
                <h2 className="text-lg font-semibold text-gray-900">
                  {section.title}
                </h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-600">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}

            <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
              <h2 className="text-lg font-semibold text-gray-900">
                Contact CLOTHIX
              </h2>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Guests can contact us with their order ID. For damaged or
                incorrect items, include photos.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
                <a
                  href={STORE_CONTACT.whatsappUrl}
                  className="text-gray-700 underline underline-offset-4 hover:text-black"
                >
                  WhatsApp {STORE_CONTACT.phone}
                </a>
                <a
                  href={`tel:${STORE_CONTACT.phone}`}
                  className="text-gray-700 underline underline-offset-4 hover:text-black"
                >
                  Call {STORE_CONTACT.phone}
                </a>
                <a
                  href={`mailto:${STORE_CONTACT.email}`}
                  className="break-all text-gray-700 underline underline-offset-4 hover:text-black"
                >
                  {STORE_CONTACT.email}
                </a>
              </div>
            </section>
          </div>

          <Link
            href="/store-policy"
            className="mt-8 inline-flex text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-black"
          >
            View shipping, payment, and cancellation policy
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

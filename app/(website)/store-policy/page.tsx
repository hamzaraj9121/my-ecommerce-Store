import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/footer";
import Header from "@/components/Header";
import {
  STORE_CONTACT,
  STORE_POLICY_SECTIONS,
} from "@/lib/store/policies";

export const metadata: Metadata = {
  title: "Store Policy | CLOTHIX",
  description: "CLOTHIX shipping, payment, cancellation, and contact details.",
};

export default function StorePolicyPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#faf9f7] px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
            CLOTHIX
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-gray-900 sm:text-4xl">
            Store policy
          </h1>

          <div className="mt-8 space-y-5">
            {STORE_POLICY_SECTIONS.map((section) => (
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

            <section
              id="contact"
              className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 sm:p-7"
            >
              <h2 className="text-lg font-semibold text-gray-900">
                Contact CLOTHIX
              </h2>
              <div className="mt-4 flex flex-col items-start gap-3 text-sm text-gray-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
                <a
                  href={STORE_CONTACT.whatsappUrl}
                  className="underline underline-offset-4 hover:text-black"
                >
                  WhatsApp {STORE_CONTACT.phone}
                </a>
                <a
                  href={`tel:${STORE_CONTACT.phone}`}
                  className="underline underline-offset-4 hover:text-black"
                >
                  Call {STORE_CONTACT.phone}
                </a>
                <a
                  href={`mailto:${STORE_CONTACT.email}`}
                  className="break-all underline underline-offset-4 hover:text-black"
                >
                  {STORE_CONTACT.email}
                </a>
              </div>
            </section>
          </div>

          <Link
            href="/return-policy"
            className="mt-8 inline-flex text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-black"
          >
            View return and exchange policy
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

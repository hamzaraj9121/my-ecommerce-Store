import { redirect } from "next/navigation";
import Header from "@/components/Header";
import CustomerAuthForm from "@/components/customer/CustomerAuthForm";
import { getSession } from "@/lib/auth/session";

export default async function CustomerLoginPage() {
  const session = await getSession();
  if (session?.user.role === "customer") {
    redirect("/account");
  }
  if (session?.user.role === "admin") {
    redirect("/admin/dashboard");
  }

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="flex min-h-screen items-center justify-center px-4 pb-12 pt-28">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
              Customer account
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-gray-900">
              Welcome to Clothix
            </h1>
            <p className="mt-3 text-sm text-gray-500">
              Log in to your account or create one in a few seconds.
            </p>
          </div>
          <CustomerAuthForm />
        </div>
      </div>
    </main>
  );
}

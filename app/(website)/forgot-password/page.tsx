import Header from "@/components/Header";
import ForgotPasswordForm from "@/components/customer/ForgotPasswordForm";

export default function ForgotPasswordPage() {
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
              Forgot your password?
            </h1>
            <p className="mt-3 text-sm text-gray-500">
              Enter your email and we&apos;ll send a link if it matches a
              customer account.
            </p>
          </div>
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}

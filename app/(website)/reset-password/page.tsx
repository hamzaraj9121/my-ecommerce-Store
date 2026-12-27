import Header from "@/components/Header";
import ResetPasswordForm from "@/components/customer/ResetPasswordForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;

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
              Reset your password
            </h1>
            <p className="mt-3 text-sm text-gray-500">
              Choose a new password for your Clothix account.
            </p>
          </div>
          <ResetPasswordForm token={typeof token === "string" ? token : ""} />
        </div>
      </div>
    </main>
  );
}

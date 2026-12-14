import type { ReactNode } from "react";
import AdminChat from "@/components/chat/AdminChat";
import { getSession } from "@/lib/auth/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  return (
    <>
      {children}
      {session?.user.role === "admin" ? <AdminChat /> : null}
    </>
  );
}

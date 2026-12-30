import type { ReactNode } from "react";
import CustomerChat from "@/components/chat/CustomerChat";

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <CustomerChat />
    </>
  );
}

"use client";

import {
  Boxes,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";

interface AdminNavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const adminNavigation: AdminNavigationItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Boxes },
  { label: "Video Ads", href: "/admin/ads", icon: Video },
  { label: "Orders", href: "/admin/orders", icon: Package },
  { label: "Returns", href: "/admin/returns", icon: RotateCcw },
  { label: "Tickets", href: "/admin/tickets", icon: MessageSquare },
];

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="space-y-1">
      {adminNavigation.map(({ label, href, icon: Icon }) => {
        const active =
          pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
            }`}
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef(pathname);

  useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      setIsOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const menuTrigger = triggerRef.current;
    document.body.style.overflow = "hidden";

    const getFocusableElements = () =>
      dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );

    getFocusableElements()?.[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = getFocusableElements();
      if (!focusableElements?.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (
        !dialogRef.current?.contains(document.activeElement) ||
        document.activeElement === dialogRef.current
      ) {
        event.preventDefault();
        firstElement.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      menuTrigger?.focus();
    };
  }, [isOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <span className="text-lg font-black tracking-tight text-slate-950">
          CLOTHIX<span className="text-indigo-600">.</span>
        </span>
        <button
          ref={triggerRef}
          type="button"
          aria-label={isOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={isOpen}
          aria-controls="admin-mobile-navigation"
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          {isOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </header>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <div className="mb-9 px-2 text-xl font-black tracking-tight text-slate-950">
          CLOTHIX<span className="text-indigo-600">.</span>
        </div>
        <NavigationLinks />
        <div className="mt-auto border-t border-slate-100 pt-4">
          <AdminLogoutButton />
        </div>
      </aside>

      {isOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        >
          <button
            type="button"
            aria-label="Close admin menu"
            tabIndex={-1}
            className="absolute inset-0 h-full w-full bg-slate-950/40"
          />
          <aside
            id="admin-mobile-navigation"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation menu"
            onClick={(event) => event.stopPropagation()}
            className="relative flex h-full w-[min(20rem,85vw)] flex-col bg-white px-5 py-6 shadow-2xl"
          >
            <div className="mb-9 flex items-center justify-between px-2">
              <span className="text-xl font-black tracking-tight text-slate-950">
                CLOTHIX<span className="text-indigo-600">.</span>
              </span>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <NavigationLinks onNavigate={() => setIsOpen(false)} />
            <div className="mt-auto border-t border-slate-100 pt-4">
              <AdminLogoutButton />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}

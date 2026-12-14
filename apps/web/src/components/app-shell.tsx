"use client";

import { BookOpen, Clock, Home, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

interface AppShellProps {
  displayName: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/session", label: "Session", icon: Clock },
  { href: "/history", label: "History", icon: BookOpen },
] as const;

export function AppShell({ displayName, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    await authClient.signOut();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-[#121110] text-[#E8E0D6] md:flex">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-[240px] lg:w-[260px] md:flex-col md:justify-between md:border-r md:border-[#2E2A27] md:bg-[#1C1A18] md:px-5 md:py-7">
        <div>
          <div className="px-2 pb-8">
            <Link href="/" className="block text-[22px] font-semibold tracking-tight text-[#E8E0D6]">
              grove
            </Link>
            <p className="mt-1 text-[12px] text-[#9C9490]">Grow together. Quietly.</p>
          </div>

          <nav aria-label="Primary" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[rgba(212,165,116,0.12)] text-[#D4A574]"
                      : "text-[#9C9490] hover:bg-[#262320] hover:text-[#E8E0D6]"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#2E2A27] pt-4">
          <p className="px-2 text-[13px] font-medium text-[#E8E0D6] truncate">{displayName}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2 flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2 text-[13px] text-[#9C9490] transition-colors duration-150 hover:bg-[#262320] hover:text-[#E8E0D6]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (capped at 720px per Design Bible) */}
      <div className="flex-1 pb-20 md:pb-12">
        <header className="flex items-center justify-between border-b border-[#2E2A27] px-6 py-4 md:hidden">
          <Link href="/" className="text-[20px] font-semibold text-[#E8E0D6]">
            grove
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-[13px] text-[#9C9490] hover:text-[#E8E0D6]"
          >
            Sign out
          </button>
        </header>

        <main className="mx-auto w-full max-w-[720px] px-6 py-8 md:px-10 md:py-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-20 flex h-14 items-center justify-around border-t border-[#2E2A27] bg-[#1C1A18] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isActive ? "text-[#D4A574]" : "text-[#9C9490]"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

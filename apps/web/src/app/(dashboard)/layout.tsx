"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { ApiError, groveApi } from "@/lib/api-client";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: groveApi.getMe,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login");
    }
  }, [meQuery.error, router]);

  if (meQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[#121110] px-6 py-12">
        <div className="mx-auto max-w-[720px] space-y-6">
          <div className="h-8 w-48 rounded-[6px] bg-[#262320]" />
          <div className="h-36 w-full rounded-[10px] bg-[#1C1A18]" />
          <div className="h-52 w-full rounded-[10px] bg-[#1C1A18]" />
        </div>
      </div>
    );
  }

  if (!meQuery.data) {
    return null;
  }

  return <AppShell displayName={meQuery.data.displayName}>{children}</AppShell>;
}

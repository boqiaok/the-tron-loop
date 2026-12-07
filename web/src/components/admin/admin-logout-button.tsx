"use client";

import { LogOut } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import posthog from "posthog-js";

import { Button } from "@/components/ui/button";
import { getAdminSession, logoutAdmin } from "@/lib/api/admin-activities";

export function AdminLogoutButton() {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/login" || pending) return;

    let cancelled = false;
    void getAdminSession()
      .then((session) => {
        if (!cancelled && posthog.get_distinct_id() !== session.id) {
          posthog.identify(session.id, { email: session.email });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [pathname, pending]);

  if (pathname === "/admin/login") return null;

  async function logout() {
    setPending(true);
    try {
      await logoutAdmin();
    } finally {
      posthog.reset();
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={logout} disabled={pending}>
      <LogOut />
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}

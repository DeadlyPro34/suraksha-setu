"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AuthLoading } from "@/components/AuthLoading";
import { getCurrentUser } from "@/lib/api";
import { homeForRole } from "@/lib/auth";
import { useLanguage } from "@/lib/language";

export default function CitizenLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const [authorized, setAuthorized] = useState(false);
  const [hash, setHash] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (user.role !== "citizen") {
          router.replace(homeForRole(user.role));
          return;
        }
        setAuthorized(true);
      })
      .catch(() => {
        if (!active) return;
        window.localStorage.removeItem("access_token");
        router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  if (!authorized) return <AuthLoading />;

  const links = [
    { href: "/", label: t("home"), active: pathname === "/" && !hash, icon: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /> },
    { href: "/#alerts", label: t("alerts"), active: pathname === "/" && hash === "#alerts", icon: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></> },
    { href: "/shelters", label: t("shelters"), active: pathname === "/shelters", icon: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></> },
    { href: "/report", label: t("report"), active: pathname === "/report", icon: <><path d="M12 5v14M5 12h14" /><circle cx="12" cy="12" r="9" /></> },
  ];

  return <>
    <div className="pb-24 md:pb-0">{children}</div>
    <nav aria-label="Citizen navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 px-2 pt-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden" style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}>
      <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        {links.map((link) => <li key={link.label}>
          <Link href={link.href} aria-current={link.active ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-xs font-semibold ${link.active ? "bg-blue-50 text-blue-800" : "text-slate-600 hover:bg-slate-50"}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{link.icon}</svg>
            {link.label}
          </Link>
        </li>)}
      </ul>
    </nav>
  </>;
}

"use client";

import type { MouseEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useThemeMode from "@/hooks/useThemeMode";
import SiteHeader from "./SiteHeader";

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isDarkMode } = useThemeMode();

  if (pathname.includes("/admin")) return null;

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("/")) return;
    event.preventDefault();

    if (href.startsWith("/#")) {
      if (pathname !== "/") {
        router.push("/");
        window.setTimeout(() => {
          const target = document.getElementById(href.slice(2));
          if (target) {
            window.scrollTo({ top: target.offsetTop - 80, behavior: "smooth" });
          }
        }, 150);
        return;
      }

      const target = document.getElementById(href.slice(2));
      if (target) {
        window.scrollTo({ top: target.offsetTop - 80, behavior: "smooth" });
      }
      return;
    }

    router.push(href);
  };

  return (
    <SiteHeader
      key={pathname}
      pathname={pathname}
      hasClubAccountQuery={searchParams?.get("clubAccount") === "true"}
      isDarkMode={isDarkMode}
      onNavigate={handleNavigate}
    />
  );
}

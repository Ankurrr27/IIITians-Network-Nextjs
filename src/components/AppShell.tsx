"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/Footer";
import type { FooterLinkRenderer } from "@/components/Footer";
import InAppNotifications from "@/components/InAppNotifications";
import Navigation from "@/components/Navigation";
import ScrollToTop from "@/components/ScrollToTop";
import { ThemeModeProvider } from "@/hooks/useThemeMode";

const footerLinkRenderer: FooterLinkRenderer = ({ href, className, children }) => (
  <Link href={href} className={className}>
    {children}
  </Link>
);

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminPage = pathname === "/admin" || pathname.includes("/admin");

  return (
    <ThemeModeProvider>
      {!isAdminPage && (
        <Suspense fallback={null}>
          <Navigation />
        </Suspense>
      )}
      {!isAdminPage && <InAppNotifications />}
      <ScrollToTop />
      <main>{children}</main>
      {!isAdminPage && (
        <Footer
          apiBaseUrl={process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api"}
          linkRenderer={footerLinkRenderer}
        />
      )}
    </ThemeModeProvider>
  );
}

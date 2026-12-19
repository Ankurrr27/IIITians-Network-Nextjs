"use client";
import { Globe, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import RequireAdmin, { AdminIdentityContext } from "@/components/RequireAdmin";

const adminLinks = [
  { label: "Network Legacy", href: "/legacy/admin", group: "Community" },
  { label: "Colleges", href: "/colleges/admin", group: "Community" },
  { label: "Events", href: "/events/admin", group: "Community" },
  { label: "Discuss", href: "/discuss/admin", group: "Community" },
  { label: "Team", href: "/team/admin", group: "Community" },
  { label: "Placements", href: "/placement/admin", group: "Operations" },
  { label: "Opportunities", href: "/admin/opportunities", group: "Operations" },
  { label: "Past Sponsors", href: "/admin/sponsors", group: "Operations" },
  { label: "Notifications", href: "/admin/notifications", group: "Operations" },
  { label: "Popup Schedule", href: "/admin/popup", group: "Operations" },
  { label: "Gallery", href: "/admin/gallery", group: "Operations" },
  { label: "Network Stats", href: "/admin/stats", group: "System" },
  { label: "Sitemap", href: "/admin/sitemap", group: "System" },
  { label: "Audit Logs", href: "/admin/logs", group: "System" },
  { label: "Manage Admins", href: "/admin/manage-admins", group: "System" },
];

const adminFooterGroups = ["Community", "Operations", "System"].map((title) => ({
  title,
  links: adminLinks.filter((link) => link.group === title),
}));

function AdminNav({ isMenuOpen, setIsMenuOpen }: { isMenuOpen: boolean; setIsMenuOpen: (v: boolean) => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const adminIdentity = useContext(AdminIdentityContext);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    router.replace("/admin");
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${isMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Mobile Drawer */}
      <aside className={`fixed bottom-0 right-0 top-0 z-[70] w-72 transform bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${isMenuOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Admin Menu</span>
            <button onClick={() => setIsMenuOpen(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-50">
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-2.5 custom-scrollbar">
            {adminLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${pathname.startsWith(link.href) ? "bg-slate-900 text-white shadow-lg shadow-slate-900/10" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="space-y-2 border-t border-slate-100 p-2.5">
            <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50">
              <Globe className="h-4 w-4" /> Public Site
            </a>
            <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-[13px] font-bold text-rose-600 transition hover:bg-rose-100">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-[100rem] px-3 sm:px-4">
          <div className="relative flex min-h-14 items-center justify-between gap-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Image src="/IIITians-Network-Logo-Blue.png" alt="IIITians Network" width={160} height={44}
                className="hidden h-9 w-auto shrink-0 mix-blend-multiply sm:block" style={{ filter: "hue-rotate(240deg) saturate(1.8) brightness(0.9)" }} />
              <div className="leading-tight">
                <h1 className="mt-1 whitespace-nowrap text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                  IIITians Network
                </h1>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Admin</p>
              </div>
            </div>

            <span
              className="absolute left-1/2 hidden max-w-[35%] -translate-x-1/2 truncate text-sm font-medium text-slate-600 lg:block"
              title={adminIdentity?.email ?? "Admin"}
            >
              {adminIdentity?.email ?? "Admin"}
            </span>

            <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
              <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600">
                <Globe className="h-3.5 w-3.5" /> Public Site
              </a>
              <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100">
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>

            <button onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label={isMenuOpen ? "Close admin menu" : "Open admin menu"} className="rounded-md bg-slate-100 p-1.5 text-slate-600 transition hover:bg-slate-200 lg:hidden">
              {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>

          <nav aria-label="Admin sections" className="hidden flex-wrap items-center justify-center gap-1 border-t border-slate-100 py-2 lg:flex">
            {adminLinks.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-md px-3 text-xs font-medium transition ${
                    isActive
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => { document.body.style.overflow = isMenuOpen ? "hidden" : "unset"; }, [isMenuOpen]);

  // Don't wrap /admin (login page) with the layout guard
  if (pathname === "/admin") return <>{children}</>;

  return (
    <RequireAdmin>
      <div className="relative min-h-screen bg-white">
        <div className="relative z-10 flex min-h-screen flex-col">
          <AdminNav key={pathname} isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
          <main className="admin-content mx-auto w-full max-w-7xl flex-1 px-3 py-3.5 sm:px-4 sm:py-4">{children}</main>
          <footer className="mt-auto border-t border-slate-700 bg-[#0b1329] py-8 text-slate-300 sm:py-10">
            <div className="mx-auto w-full max-w-[80rem] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 gap-x-8 gap-y-10 border-b border-slate-800 pb-9 sm:gap-x-12 lg:grid-cols-4">
                <div className="col-span-2 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center gap-2 text-white">
                    <ShieldCheck className="h-5 w-5 text-emerald-500" />
                    <span className="text-base font-semibold text-white">IIITians Network Admin</span>
                  </div>
                  <p className="mt-3 max-w-xs text-sm leading-6 text-slate-300">
                    Secure tools for reviewing submissions, maintaining network data, and managing administrator access.
                  </p>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
                    Authorized personnel only
                  </p>
                  <Link
                    href="/"
                    className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-medium text-slate-300 transition-colors hover:text-white"
                  >
                    <Globe className="h-4 w-4" />
                    Public site
                  </Link>
                </div>

                {adminFooterGroups.map((group) => (
                  <div key={group.title}>
                    <h3 className="mb-4 text-base font-semibold uppercase tracking-[0.14em] !text-white">
                      {group.title}
                    </h3>
                    <ul className="flex flex-col gap-3">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col items-center justify-between gap-4 sm:flex-row">
                <p className="text-xs font-medium text-slate-300">
                  © {new Date().getFullYear()} IIITians Network · Secure Admin Portal
                </p>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">Authenticated Session</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </RequireAdmin>
  );
}

import Link from "next/link";
import { ArrowRight, Compass, Home, Map } from "lucide-react";

const links = [
  ["Go to homepage", "/", Home],
  ["Browse the sitemap", "/sitemap", Map],
] as const;

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-5rem)] items-center bg-slate-50 px-5 py-16 sm:px-8">
      <div className="mx-auto w-full max-w-xl text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200"><Compass className="h-6 w-6" /></div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">404</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">This page doesn’t exist or may have moved.</p>
        <div className="mt-6 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
          {links.map(([label, href, Icon], index) => <Link key={href} href={href} className={index === 0 ? "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700" : "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"}><Icon className="h-4 w-4" />{label}{index === 0 && <ArrowRight className="h-4 w-4" />}</Link>)}
        </div>
      </div>
    </main>
  );
}

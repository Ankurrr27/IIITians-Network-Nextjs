import type { Metadata } from "next";
import WebsiteContributions from "../../../docs-site/src/components/WebsiteContributions";

export const metadata: Metadata = {
  title: "Website Contributions",
  description: "Live GitHub contribution rankings for the IIITians Network website.",
};

export default function WebsiteContributionPage() {
  return (
    <main className="ui-page-bg min-h-screen px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 border-b border-slate-200 pb-5">
          <h1 className="m-0 text-2xl font-black tracking-tight text-slate-950 sm:text-4xl">Website Contributions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Explore the people building and improving the IIITians Network website, ranked by their GitHub contributions.
          </p>
        </div>
        <WebsiteContributions />
      </div>
    </main>
  );
}

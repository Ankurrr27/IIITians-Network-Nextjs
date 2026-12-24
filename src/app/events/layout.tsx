import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "IIIT Campus Events & Hackathons",
  description: "Browse verified hackathons, fests, technical events, workshops, and webinars across all 31 IIITs. Connect with other campus communities.",
  keywords: [
    "IIIT events",
    "IIIT student community",
    "IIIT campus fests",
    "IIIT hackathons",
    "IIIT clubs",
    "college fests India"
  ],
  alternates: {
    canonical: "https://www.iiitiansnetwork.in/events",
  },
  openGraph: {
    title: "IIIT Campus Events & Hackathons | IIITians Network",
    description: "Browse and discover fests, hackathons, and technical events across all IIIT campuses.",
    url: "https://www.iiitiansnetwork.in/events",
    type: "website",
  },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  const eventBreadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.iiitiansnetwork.in"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Events",
        "item": "https://www.iiitiansnetwork.in/events"
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventBreadcrumbSchema) }}
      />
      {children}
    </>
  );
}

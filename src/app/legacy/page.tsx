// SSR Server Component for /legacy
import type { Metadata } from "next";
import connectDB from "@/lib/mongoose";

export const dynamic = 'force-dynamic';

import Alumni from "@/models/Alumni";
import type { IAlumni } from "@/types";
import { sortLegacyEntries } from "@/lib/legacySort";
import LegacyClient from "./LegacyClient";

export const metadata: Metadata = {
  title: "Network Legacy",
  description: "Discover IIITians who shaped the network — alumni, past team members, and student leaders.",
};

function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

export default async function LegacyPage() {
  let alumni: unknown[] = [];
  try {
    await connectDB();
    const rawAlumni = await Alumni.find({
      $or: [{ status: "approved" }, { status: { $exists: false } }],
    })
      .sort({ graduationYear: -1, createdAt: -1 })
      .limit(300)
      .lean();

    alumni = sortLegacyEntries(rawAlumni);
  } catch (error) {
    console.error("Failed to fetch legacy members from DB:", error);
  }

  return <LegacyClient initialAlumni={serialize(alumni) as unknown as IAlumni[]} />;
}

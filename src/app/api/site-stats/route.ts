import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import SiteStats from "@/models/SiteStats";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";
import { createAdminLog } from "@/lib/adminLog";

const editableStatKeys = [
  "instagramFollowers",
  "linkedinFollowers",
  "overallReach",
  "totalViews",
] as const;

interface SiteStatsInput {
  instagramFollowers: number;
  linkedinFollowers: number;
  overallReach: number;
  totalViews: number;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isSiteStatsInput(value: unknown): value is SiteStatsInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return editableStatKeys.every((key) => isNonNegativeInteger(record[key]));
}

export async function GET() {
  try {
    await connectDB();
    let stats = await SiteStats.findOne();
    if (!stats) {
      stats = await SiteStats.create({
        totalViews: 0,
        totalVisits: 0,
        instagramFollowers: 12400,
        linkedinFollowers: 18500,
        overallReach: 750000,
      });
    } else {
      let updated = false;
      if (stats.instagramFollowers === undefined) {
        stats.instagramFollowers = 12400;
        updated = true;
      }
      if (stats.linkedinFollowers === undefined) {
        stats.linkedinFollowers = 18500;
        updated = true;
      }
      if (stats.overallReach === undefined) {
        stats.overallReach = 750000;
        updated = true;
      }
      if (updated) {
        await stats.save();
      }
    }
    return NextResponse.json(stats);
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const payload = requireAdmin(req);
  if (isNextResponse(payload)) return payload;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid stats payload." }, { status: 400 });
  }

  if (!isSiteStatsInput(body)) {
    return NextResponse.json(
      { message: "Each stat must be a non-negative whole number." },
      { status: 400 }
    );
  }

  const statsInput = {
    instagramFollowers: body.instagramFollowers,
    linkedinFollowers: body.linkedinFollowers,
    overallReach: body.overallReach,
    totalViews: body.totalViews,
  };

  try {
    await connectDB();
    const stats = await SiteStats.findOneAndUpdate(
      {},
      { $set: statsInput },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    await createAdminLog({
      adminId: payload.id,
      action: "SITE_STATS_UPDATED",
      targetResource: "Site Stats",
      targetId: stats ? String(stats._id) : undefined,
      details: `Updated site statistics: ${editableStatKeys.map((key) => `${key}=${statsInput[key]}`).join(", ")}.`,
    });
    return NextResponse.json(stats);
  } catch (err: unknown) {
    return NextResponse.json(
      { message: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}

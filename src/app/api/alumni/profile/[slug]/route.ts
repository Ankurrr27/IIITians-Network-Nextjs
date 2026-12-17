import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Alumni from "@/models/Alumni";
import TeamMember from "@/models/TeamMember";
import { verifyLegacyProfileToken } from "@/lib/auth";

function getToken(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const token = getToken(req);
  if (!token || !verifyLegacyProfileToken(token)) {
    return NextResponse.json({ message: "Sign in with Google to view member profiles." }, { status: 401 });
  }

  try {
    await connectDB();
    const { slug } = await params;
    const normalizedSlug = decodeURIComponent(slug).trim().toLowerCase();
    const profile = await Alumni.findOne({
      status: "approved",
      $expr: {
        $eq: [{ $arrayElemAt: [{ $split: [{ $toLower: "$email" }, "@"] }, 0] }, normalizedSlug],
      },
    }).lean();

    if (!profile) {
      return NextResponse.json({ message: "The requested legacy profile could not be found." }, { status: 404 });
    }

    if (profile.legacyType === "team_member" && profile.sourceTeamMemberId) {
      const teamMember = await TeamMember.findById(profile.sourceTeamMemberId).select("photo").lean();
      if (teamMember?.photo?.url) profile.photo = teamMember.photo;
    }

    return NextResponse.json({ profile });
  } catch (error: unknown) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Could not load the requested profile." },
      { status: 500 }
    );
  }
}

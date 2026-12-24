import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Event from "@/models/Event";
import { requireAdmin, isNextResponse } from "@/lib/requireAdmin";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { createAdminLog } from "@/lib/adminLog";
import Alumni from "@/models/Alumni";
import { verifyLegacyProfileToken } from "@/lib/auth";
import DiscussAccount from "@/models/DiscussAccount";
import jwt from "jsonwebtoken";

function getDiscussAccountId(req: NextRequest): string | null {
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET || "") as { id?: string; kind?: string };
    return decoded.kind === "discuss_account" && decoded.id ? decoded.id : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const includeAll = req.nextUrl.searchParams.get("status") === "all";
    if (includeAll) {
      const admin = requireAdmin(req);
      if (isNextResponse(admin)) return admin;
    }
    const query = includeAll ? {} : { $or: [{ status: "approved" }, { status: { $exists: false } }] };
    const events = await Event.find(query).sort({ date: -1 });
    return NextResponse.json(events);
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const authorization = req.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const legacyPayload = token ? verifyLegacyProfileToken(token) : null;
    const discussAccountId = getDiscussAccountId(req);
    const adminPayload = requireAdmin(req);
    const isLegacySubmitter = Boolean(legacyPayload);
    const isClubSubmitter = Boolean(discussAccountId);
    if (!isLegacySubmitter && !isClubSubmitter && isNextResponse(adminPayload)) return adminPayload;

    const legacyProfile = legacyPayload
      ? await Alumni.findOne({ _id: legacyPayload.id, email: legacyPayload.email })
      : null;
    if (isLegacySubmitter && !legacyProfile) {
      return NextResponse.json({ message: "Your Legacy profile could not be found." }, { status: 404 });
    }
    const discussAccount = discussAccountId ? await DiscussAccount.findById(discussAccountId) : null;
    if (isClubSubmitter && !discussAccount) {
      return NextResponse.json({ message: "Your club account could not be found." }, { status: 404 });
    }
    if (isClubSubmitter && !discussAccount?.isAuthorized) {
      return NextResponse.json({ message: "Your club account must be approved before submitting events." }, { status: 403 });
    }
    
    const formData = await req.formData();
    const file = formData.get("banner") as File | null;
    
    const fields: Record<string, FormDataEntryValue> = {};
    for (const [key, value] of formData.entries()) {
      if (key !== "banner") fields[key] = value;
    }
    if (discussAccount) {
      fields.collegeName = discussAccount.collegeName;
      fields.clubName = discussAccount.clubName;
    }

    let bannerData: { public_id?: string; url: string } | undefined;
    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await uploadToCloudinary(buffer, { folder: "iiitians/events" });
      bannerData = { public_id: result.public_id, url: result.secure_url };
    }

    const event = await Event.create({
      ...fields,
      banner: bannerData,
      status: isLegacySubmitter || isClubSubmitter ? "pending" : "approved",
      submittedByEmail: legacyProfile?.email || discussAccount?.email,
      submittedByName: legacyProfile?.name || discussAccount?.clubName,
    });
    if (!isLegacySubmitter && !isNextResponse(adminPayload)) {
      await createAdminLog({
        adminId: adminPayload.id,
        action: "EVENT_CREATED",
        targetResource: "Event",
        targetId: String(event._id),
        details: "Created an event.",
      });
    }
    return NextResponse.json(
      { ...event.toObject(), message: isLegacySubmitter || isClubSubmitter ? "Event submitted for approval." : "Event created." },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 400 });
  }
}

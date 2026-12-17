import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import AppNotification from "@/models/AppNotification";
import { requireAdmin, isNextResponse } from "@/lib/requireAdmin";
import { createAdminLog } from "@/lib/adminLog";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const isAdminRequest = new URL(req.url).searchParams.get("scope") === "admin";
    if (isAdminRequest) {
      const payload = requireAdmin(req);
      if (isNextResponse(payload)) return payload;
    }

    const notifications = await AppNotification.find(
      isAdminRequest ? {} : { isActive: true }
    ).sort({ order: 1, createdAt: -1 });
    return NextResponse.json(notifications);
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const body = await req.json();
    const notification = await AppNotification.create(body);
    await createAdminLog({
      adminId: payload.id,
      action: "NOTIFICATION_CREATED",
      targetResource: "Notification",
      targetId: String(notification._id),
      details: `Created notification "${notification.title}".`,
    });
    return NextResponse.json(notification, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 400 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";
import { createAdminLog } from "@/lib/adminLog";

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;

    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: "Current and new passwords are required" },
        { status: 400 }
      );
    }
    if (
      newPassword.trim().length < 12 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return NextResponse.json(
        { message: "New passwords must be at least 12 characters and no more than 72 bytes" },
        { status: 400 }
      );
    }

    const admin = await Admin.findById(payload.id);
    if (!admin) return NextResponse.json({ message: "Admin not found" }, { status: 404 });

    const currentPasswordMatches = await bcrypt.compare(currentPassword, admin.password);
    if (!currentPasswordMatches) {
      return NextResponse.json({ message: "Current password is incorrect" }, { status: 401 });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();
    await createAdminLog({
      adminId: payload.id,
      action: "ADMIN_PASSWORD_CHANGED",
      targetResource: "Admin",
      targetId: payload.id,
      details: "Changed own password after current-password verification.",
    });
    return NextResponse.json({ message: "Your password was changed successfully" });
  } catch (error: unknown) {
    console.error("Failed to change admin password:", error);
    return NextResponse.json(
      { message: "Unable to change your password right now" },
      { status: 500 }
    );
  }
}

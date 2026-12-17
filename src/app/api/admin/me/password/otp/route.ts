import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongoose";
import { matchesAdminOtp } from "@/lib/adminOtp";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";
import { createAdminLog } from "@/lib/adminLog";

const INVALID_CODE_MESSAGE = "The code is invalid or expired. Request a new code and try again.";

export async function PATCH(req: NextRequest) {
  const payload = requireAdmin(req);
  if (isNextResponse(payload)) return payload;

  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (newPassword.trim().length < 12 || Buffer.byteLength(newPassword, "utf8") > 72) {
      return NextResponse.json(
        { message: "New passwords must be at least 12 characters and no more than 72 bytes." },
        { status: 400 }
      );
    }

    await connectDB();
    const admin = await Admin.findById(payload.id).select("email role");
    if (!admin || admin.role !== "super_admin") {
      return NextResponse.json(
        { message: "Only a super admin can reset their password with email verification." },
        { status: 403 }
      );
    }

    const email = admin.email.trim().toLowerCase();
    const challenge = await AdminLoginCode.findOne({
      email,
      purpose: "password_reset",
      expiresAt: { $gt: new Date() },
      attemptsRemaining: { $gt: 0 },
    });
    if (!challenge) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    if (!matchesAdminOtp(email, code, challenge.codeHash, "password_reset")) {
      const updatedChallenge = await AdminLoginCode.findOneAndUpdate(
        {
          _id: challenge._id,
          purpose: "password_reset",
          codeHash: challenge.codeHash,
          expiresAt: { $gt: new Date() },
          attemptsRemaining: { $gt: 0 },
        },
        { $inc: { attemptsRemaining: -1 } },
        { new: true }
      );
      if (updatedChallenge?.attemptsRemaining === 0) {
        await AdminLoginCode.deleteOne({
          _id: challenge._id,
          purpose: "password_reset",
          codeHash: challenge.codeHash,
          attemptsRemaining: 0,
        });
      }
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const consumed = await AdminLoginCode.deleteOne({
      _id: challenge._id,
      purpose: "password_reset",
      codeHash: challenge.codeHash,
      expiresAt: { $gt: new Date() },
      attemptsRemaining: { $gt: 0 },
    });
    if (consumed.deletedCount !== 1) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const updatedAdmin = await Admin.findOneAndUpdate(
      { _id: admin._id, role: "super_admin" },
      { $set: { password: passwordHash } },
      { new: false }
    );
    if (!updatedAdmin) {
      return NextResponse.json(
        { message: "Super admin account no longer exists or is no longer authorized." },
        { status: 403 }
      );
    }

    await createAdminLog({
      adminId: payload.id,
      action: "ADMIN_PASSWORD_CHANGED",
      targetResource: "Admin",
      targetId: payload.id,
      details: "Changed own password after email-code verification.",
    });
    return NextResponse.json({ message: "Your password was changed successfully." });
  } catch (error: unknown) {
    console.error("Failed to change super admin password with email verification:", error);
    return NextResponse.json(
      { message: "Unable to change your password right now." },
      { status: 500 }
    );
  }
}

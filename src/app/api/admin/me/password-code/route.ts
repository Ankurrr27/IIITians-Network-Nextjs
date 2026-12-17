import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_OTP_SEND_COOLDOWN_MS, ADMIN_OTP_TTL_MS, hashAdminOtp } from "@/lib/adminOtp";
import connectDB from "@/lib/mongoose";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";
import { createAdminLog } from "@/lib/adminLog";

export async function POST(req: NextRequest) {
  const payload = requireAdmin(req);
  if (isNextResponse(payload)) return payload;

  try {
    await connectDB();
    const admin = await Admin.findById(payload.id).select("email role");
    if (!admin || admin.role !== "super_admin") {
      return NextResponse.json(
        { message: "Only a super admin can reset their password with email verification." },
        { status: 403 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!apiKey || !from || !process.env.JWT_SECRET) {
      console.error("Email password reset requires RESEND_API_KEY, RESEND_FROM_EMAIL, and JWT_SECRET.");
      return NextResponse.json(
        { message: "Email verification is currently unavailable. Contact the site administrator." },
        { status: 503 }
      );
    }

    const email = admin.email.trim().toLowerCase();
    const now = new Date();
    const existingCode = await AdminLoginCode.findOne({ email });
    if (
      existingCode &&
      now.getTime() - existingCode.lastSentAt.getTime() < ADMIN_OTP_SEND_COOLDOWN_MS
    ) {
      return NextResponse.json(
        { message: "A verification code was sent recently. Please wait before requesting another." },
        { status: 429 }
      );
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = hashAdminOtp(email, code, "password_reset");
    const challenge = await AdminLoginCode.findOneAndUpdate(
      { email },
      {
        $set: {
          purpose: "password_reset",
          codeHash,
          expiresAt: new Date(now.getTime() + ADMIN_OTP_TTL_MS),
          attemptsRemaining: 5,
          lastSentAt: now,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Your IIITians Network password verification code",
        text: `Your password verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
      }),
    });

    if (!resendResponse.ok) {
      await AdminLoginCode.deleteOne({
        _id: challenge._id,
        purpose: "password_reset",
        codeHash,
      });
      console.error(`Resend failed to send the admin password code (HTTP ${resendResponse.status}).`);
      return NextResponse.json(
        { message: "Unable to send a verification code right now. Please try again later." },
        { status: 502 }
      );
    }

    await createAdminLog({
      adminId: payload.id,
      action: "ADMIN_PASSWORD_CODE_REQUESTED",
      targetResource: "Admin",
      targetId: payload.id,
      details: "Requested an email verification code to change own password.",
    });
    return NextResponse.json({ message: "A verification code was sent to your admin email." });
  } catch (error: unknown) {
    console.error("Failed to request an admin password verification code:", error);
    return NextResponse.json(
      { message: "Unable to send a verification code right now. Please try again later." },
      { status: 500 }
    );
  }
}

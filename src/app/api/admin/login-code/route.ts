import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";
import {
  ADMIN_OTP_SEND_COOLDOWN_MS,
  ADMIN_OTP_TTL_MS,
  hashAdminOtp,
} from "@/lib/adminOtp";

const genericResponse = {
  message: "If this email has admin access, a sign-in code has been sent.",
};
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254) {
      return NextResponse.json(genericResponse);
    }

    const allowedEmail = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
    if (!allowedEmail || email !== allowedEmail) {
      return NextResponse.json(genericResponse);
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!apiKey || !from || !process.env.JWT_SECRET) {
      console.error("Email admin sign-in requires RESEND_API_KEY, RESEND_FROM_EMAIL, and JWT_SECRET.");
      return NextResponse.json(
        { message: "Email sign-in is currently unavailable. Contact the site administrator." },
        { status: 503 }
      );
    }

    await connectDB();
    const admin = await Admin.findOne({ email: allowedEmail });
    if (!admin) return NextResponse.json(genericResponse);

    const now = new Date();
    const existingCode = await AdminLoginCode.findOne({ email: allowedEmail });
    if (existingCode && now.getTime() - existingCode.lastSentAt.getTime() < ADMIN_OTP_SEND_COOLDOWN_MS) {
      return NextResponse.json(genericResponse);
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = hashAdminOtp(allowedEmail, code, "sign_in");
    const challenge = await AdminLoginCode.findOneAndUpdate(
      { email: allowedEmail },
      {
        $set: {
          purpose: "sign_in",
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
        to: [allowedEmail],
        subject: "Your IIITians Network admin sign-in code",
        text: `Your admin sign-in code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
      }),
    });

    if (!resendResponse.ok) {
      await AdminLoginCode.deleteOne({
        _id: challenge._id,
        purpose: "sign_in",
        codeHash,
      });
      console.error(`Resend failed to send the admin sign-in code (HTTP ${resendResponse.status}).`);
      return NextResponse.json(
        { message: "Unable to send a sign-in code right now. Please try again later." },
        { status: 502 }
      );
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error("Failed to request admin sign-in code:", error);
    return NextResponse.json(
      { message: "Unable to send a sign-in code right now. Please try again later." },
      { status: 500 }
    );
  }
}

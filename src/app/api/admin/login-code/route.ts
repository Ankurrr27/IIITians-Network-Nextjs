import { createHmac, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";

const genericResponse = {
  message: "If this email has admin access, a sign-in code has been sent.",
};
const CODE_TTL_MS = 10 * 60 * 1000;
const SEND_COOLDOWN_MS = 60 * 1000;

function hashCode(email: string, code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET not configured");
  return createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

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
    if (existingCode && now.getTime() - existingCode.lastSentAt.getTime() < SEND_COOLDOWN_MS) {
      return NextResponse.json(genericResponse);
    }

    const code = String(randomInt(100000, 1000000));
    const challenge = await AdminLoginCode.findOneAndUpdate(
      { email: allowedEmail },
      {
        $set: {
          codeHash: hashCode(allowedEmail, code),
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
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
      await AdminLoginCode.deleteOne({ _id: challenge._id });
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

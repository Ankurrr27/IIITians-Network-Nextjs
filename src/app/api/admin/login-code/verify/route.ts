import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import { createAdminSession } from "@/lib/adminSession";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";

const INVALID_CODE_MESSAGE = "The code is invalid or expired. Request a new code and try again.";

function hashCode(email: string, code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET not configured");
  return createHmac("sha256", secret).update(`${email}:${code}`).digest();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const allowedEmail = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();

    if (!allowedEmail || email !== allowedEmail) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    await connectDB();
    const challenge = await AdminLoginCode.findOne({
      email: allowedEmail,
      expiresAt: { $gt: new Date() },
      attemptsRemaining: { $gt: 0 },
    });
    if (!challenge) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const suppliedHash = hashCode(allowedEmail, code);
    const storedHash = Buffer.from(challenge.codeHash, "hex");
    const matches =
      /^\d{6}$/.test(code) &&
      storedHash.length === suppliedHash.length &&
      timingSafeEqual(storedHash, suppliedHash);

    if (!matches) {
      const updatedChallenge = await AdminLoginCode.findOneAndUpdate(
        { _id: challenge._id, attemptsRemaining: { $gt: 0 } },
        { $inc: { attemptsRemaining: -1 } },
        { new: true }
      );
      if (updatedChallenge?.attemptsRemaining === 0) {
        await AdminLoginCode.deleteOne({ _id: challenge._id });
      }
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const consumed = await AdminLoginCode.deleteOne({
      _id: challenge._id,
      codeHash: challenge.codeHash,
      expiresAt: { $gt: new Date() },
      attemptsRemaining: { $gt: 0 },
    });
    if (consumed.deletedCount !== 1) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const admin = await Admin.findOne({ email: allowedEmail });
    if (!admin) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    return NextResponse.json(await createAdminSession(admin));
  } catch (error) {
    console.error("Failed to verify admin sign-in code:", error);
    return NextResponse.json(
      { message: "Unable to verify the sign-in code right now. Please try again." },
      { status: 500 }
    );
  }
}

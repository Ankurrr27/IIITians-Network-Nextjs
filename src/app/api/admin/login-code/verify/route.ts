import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import { createAdminSession } from "@/lib/adminSession";
import Admin from "@/models/Admin";
import AdminLoginCode from "@/models/AdminLoginCode";
import { matchesAdminOtp } from "@/lib/adminOtp";

const INVALID_CODE_MESSAGE = "The code is invalid or expired. Request a new code and try again.";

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
      $or: [{ purpose: "sign_in" }, { purpose: { $exists: false } }],
      expiresAt: { $gt: new Date() },
      attemptsRemaining: { $gt: 0 },
    });
    if (!challenge) {
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    if (!matchesAdminOtp(allowedEmail, code, challenge.codeHash, "sign_in")) {
      const updatedChallenge = await AdminLoginCode.findOneAndUpdate(
        {
          _id: challenge._id,
          codeHash: challenge.codeHash,
          attemptsRemaining: { $gt: 0 },
          $or: [{ purpose: "sign_in" }, { purpose: { $exists: false } }],
        },
        { $inc: { attemptsRemaining: -1 } },
        { new: true }
      );
      if (updatedChallenge?.attemptsRemaining === 0) {
        await AdminLoginCode.deleteOne({
          _id: challenge._id,
          codeHash: challenge.codeHash,
          attemptsRemaining: 0,
          $or: [{ purpose: "sign_in" }, { purpose: { $exists: false } }],
        });
      }
      return NextResponse.json({ message: INVALID_CODE_MESSAGE }, { status: 401 });
    }

    const consumed = await AdminLoginCode.deleteOne({
      _id: challenge._id,
      codeHash: challenge.codeHash,
      $or: [{ purpose: "sign_in" }, { purpose: { $exists: false } }],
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

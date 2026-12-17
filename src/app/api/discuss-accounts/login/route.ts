import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import DiscussAccount from "@/models/DiscussAccount";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


const escapeRegex = (string: string) => {
  return string.replace(/[/\-\\^$*+?.()|[\]{}]/g, "\\$&");
};

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const clubName = typeof body.clubName === "string" ? body.clubName.trim() : "";
    const contactName = typeof body.contactName === "string" ? body.contactName.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!password || (!email && (!clubName || !contactName))) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const account = email
      ? await DiscussAccount.findOne({ email })
      : await DiscussAccount.findOne({
          contactName: { $regex: new RegExp(`^${escapeRegex(contactName)}$`, "i") },
          clubName: { $regex: new RegExp(`^${escapeRegex(clubName)}$`, "i") },
        });

    if (!account) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!account.password) {
      return NextResponse.json(
        { message: "This account uses Google sign-in. Continue with Google to log in." },
        { status: 401 }
      );
    }

    const match =
      password === account.password ||
      await bcrypt.compare(password, account.password).catch(() => false);
    if (!match) {
      return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET not configured");

    const token = jwt.sign({ id: account._id.toString(), kind: "discuss_account" }, secret, { expiresIn: "36500d" });

    account.lastLogin = new Date();
    await account.save();

    return NextResponse.json({
      token,
      account: {
        _id: account._id,
        collegeName: account.collegeName,
        clubName: account.clubName,
        contactName: account.contactName,
        contactPhone: account.contactPhone,
        website: account.website,
        instagramHandle: account.instagramHandle,
        email: account.email,
        role: account.role,
        isAuthorized: account.isAuthorized,
        badgeLabel: account.badgeLabel,
        lastLogin: account.lastLogin,
        createdAt: account.createdAt,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

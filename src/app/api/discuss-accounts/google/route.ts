import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import DiscussAccount, { type IDiscussAccountDocument } from "@/models/DiscussAccount";

const googleClient = new OAuth2Client();

function normalizeInstagramHandle(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/^@/, "") : "";
}

function accountResponse(account: IDiscussAccountDocument | null) {
  if (!account) return null;

  return {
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
  };
}

export async function GET() {
  const clientId = process.env.CLIENT_ID;
  if (!clientId) {
    return NextResponse.json({ message: "Google sign-in is not configured" }, { status: 503 });
  }

  return NextResponse.json(
    { clientId },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const clientId = process.env.CLIENT_ID;
    if (!clientId) {
      return NextResponse.json({ message: "Google sign-in is not configured" }, { status: 503 });
    }

    const body = await req.json();
    const credential = typeof body.credential === "string" ? body.credential : "";
    const mode = body.mode;
    if (!credential || (mode !== "login" && mode !== "register")) {
      return NextResponse.json({ message: "A valid Google credential and action are required" }, { status: 400 });
    }

    let googlePayload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      googlePayload = ticket.getPayload();
    } catch {
      return NextResponse.json({ message: "Google could not verify this sign-in. Please try again." }, { status: 401 });
    }

    if (!googlePayload?.sub || !googlePayload.email || googlePayload.email_verified !== true) {
      return NextResponse.json({ message: "Google must provide a verified email address" }, { status: 401 });
    }

    const email = googlePayload.email.trim().toLowerCase();
    await connectDB();

    if (mode === "register") {
      const collegeName = typeof body.collegeName === "string" ? body.collegeName.trim() : "";
      const clubName = typeof body.clubName === "string" ? body.clubName.trim() : "";
      const suppliedEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const instagramHandle = normalizeInstagramHandle(body.handle ?? body.instagramHandle);
      const password = typeof body.password === "string" ? body.password : "";

      if (
        !collegeName ||
        !clubName ||
        suppliedEmail !== email ||
        !/^[a-zA-Z0-9._]{1,30}$/.test(instagramHandle) ||
        !password
      ) {
        return NextResponse.json(
          { message: "Enter all five registration fields and use the same email as your Google account" },
          { status: 400 }
        );
      }

      const exists = await DiscussAccount.findOne({ email });
      if (exists) {
        return NextResponse.json({ message: "An account already uses this email. Please sign in instead." }, { status: 409 });
      }

      const account = await DiscussAccount.create({
        collegeName,
        clubName,
        contactName: "",
        email,
        instagramHandle,
        password: await bcrypt.hash(password, 10),
        googleId: googlePayload.sub,
      });

      return NextResponse.json(
        {
          message: "Discuss account created. Wait for admin authorization.",
          account: accountResponse(account),
        },
        { status: 201 }
      );
    }

    const account = await DiscussAccount.findOne({ email });
    if (!account) {
      return NextResponse.json({ message: "No club account uses this Google email. Register first." }, { status: 404 });
    }

    if (account.googleId && account.googleId !== googlePayload.sub) {
      return NextResponse.json({ message: "This email is connected to a different Google account." }, { status: 409 });
    }

    if (!account.googleId) account.googleId = googlePayload.sub;
    account.lastLogin = new Date();
    await account.save();

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET not configured");
    const token = jwt.sign(
      { id: account._id.toString(), kind: "discuss_account" },
      secret,
      { expiresIn: "36500d" }
    );

    return NextResponse.json({ token, account: accountResponse(account) });
  } catch (error: unknown) {
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ message: "Discuss account already exists" }, { status: 409 });
    }
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Server error" },
      { status: 500 }
    );
  }
}

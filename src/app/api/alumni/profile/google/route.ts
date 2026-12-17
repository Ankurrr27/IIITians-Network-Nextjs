import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import connectDB from "@/lib/mongoose";
import Alumni from "@/models/Alumni";
import { signLegacyProfileToken } from "@/lib/auth";

const googleClient = new OAuth2Client();
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function POST(req: NextRequest) {
  try {
    const clientId = process.env.CLIENT_ID;
    if (!clientId) {
      return NextResponse.json({ message: "Google sign-in is not configured" }, { status: 503 });
    }

    const body = await req.json();
    const credential = typeof body.credential === "string" ? body.credential : "";
    if (!credential) {
      return NextResponse.json({ message: "A Google sign-in credential is required" }, { status: 400 });
    }

    let googlePayload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
      googlePayload = ticket.getPayload();
    } catch {
      return NextResponse.json({ message: "Google could not verify this sign-in. Please try again." }, { status: 401 });
    }

    if (!googlePayload?.email || googlePayload.email_verified !== true) {
      return NextResponse.json({ message: "Google must provide a verified email address" }, { status: 401 });
    }

    const email = googlePayload.email.trim().toLowerCase();
    await connectDB();
    const profile = await Alumni.findOne({
      email: new RegExp(`^${escapeRegex(email)}$`, "i"),
    });

    if (!profile) {
      return NextResponse.json(
        { message: "No existing legacy profile matches this Google account." },
        { status: 404 }
      );
    }

    const token = signLegacyProfileToken({ id: profile._id.toString(), email });
    return NextResponse.json({
      token,
      profile: profile.toObject(),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Could not sign in to the legacy profile." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import DiscussAccount from "@/models/DiscussAccount";
import bcrypt from "bcryptjs";

function normalizeInstagramHandle(value = ""): string {
  return value.trim().replace(/^@/, "");
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const collegeName = typeof body.collegeName === "string" ? body.collegeName.trim() : "";
    const clubName = typeof body.clubName === "string" ? body.clubName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const handle = typeof body.handle === "string"
      ? body.handle
      : typeof body.instagramHandle === "string"
        ? body.instagramHandle
        : "";
    const instagramHandle = normalizeInstagramHandle(handle);
    const password = typeof body.password === "string" ? body.password : "";
    const contactName = typeof body.contactName === "string" ? body.contactName.trim() : "";
    const contactPhone = typeof body.contactPhone === "string" ? body.contactPhone.trim() : "";
    const website = typeof body.website === "string" ? body.website.trim() : "";

    if (
      !collegeName ||
      !clubName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^[a-zA-Z0-9._]{1,30}$/.test(instagramHandle) ||
      !password
    ) {
      return NextResponse.json(
        { message: "Enter a valid email, Instagram handle, club name, college, and password" },
        { status: 400 }
      );
    }

    const exists = await DiscussAccount.findOne({ email });
    if (exists) {
      return NextResponse.json({ message: "Discuss account already exists" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 10);

    const account = await DiscussAccount.create({
      collegeName,
      clubName,
      contactName,
      contactPhone,
      website,
      email,
      instagramHandle,
      password: hashed,
    });

    return NextResponse.json({
      message: "Discuss account created. Wait for admin authorization.",
      account: {
        _id: account._id,
        collegeName: account.collegeName,
        clubName: account.clubName,
        contactName: account.contactName,
        instagramHandle: account.instagramHandle,
        email: account.email,
        isAuthorized: account.isAuthorized,
        createdAt: account.createdAt,
      },
    }, { status: 201 });
  } catch (err: unknown) {
    if ((err as { code?: number }).code === 11000) {
      return NextResponse.json({ message: "Discuss account already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

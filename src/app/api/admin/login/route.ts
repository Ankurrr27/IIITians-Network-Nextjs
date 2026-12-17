import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import bcrypt from "bcryptjs";
import { createAdminSession } from "@/lib/adminSession";

// ─── POST /api/admin/login ───────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { email, password } = await req.json();
    const normalized = email?.trim().toLowerCase();

    if (!normalized || !password)
      return NextResponse.json({ message: "Email & password required" }, { status: 400 });

    const admin = await Admin.findOne({ email: normalized });
    if (!admin)
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

    const match = await bcrypt.compare(password, admin.password);
    if (!match)
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

    return NextResponse.json(await createAdminSession(admin));
  } catch (err: unknown) {
    return NextResponse.json(
      { message: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import DiscussAccount from "@/models/DiscussAccount";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const handle = request.nextUrl.searchParams.get("handle")?.trim();
    if (!handle) return NextResponse.json({ message: "Account handle is required" }, { status: 400 });

    const account = await DiscussAccount.findOne({
      email: { $regex: `^${handle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}@`, $options: "i" },
    }).select("-password").lean();

    if (!account) return NextResponse.json({ message: "Public club profile not found" }, { status: 404 });
    return NextResponse.json(account);
  } catch (error: unknown) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Server error" }, { status: 500 });
  }
}

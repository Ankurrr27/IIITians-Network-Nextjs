import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Sponsor from "@/models/Sponsor";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";

export async function GET(request: NextRequest) {
  const admin = requireAdmin(request);
  if (isNextResponse(admin)) return admin;
  await connectDB();
  return NextResponse.json(await Sponsor.find().sort({ order: 1, name: 1 }).lean());
}

export async function POST(request: NextRequest) {
  const admin = requireAdmin(request);
  if (isNextResponse(admin)) return admin;
  try {
    await connectDB();
    const body = await request.json();
    if (!body.name?.trim() || !body.logoUrl?.trim()) return NextResponse.json({ message: "Sponsor name and logo URL are required." }, { status: 400 });
    return NextResponse.json(await Sponsor.create({ name: body.name, logoUrl: body.logoUrl, website: body.website || "", description: body.description || "", active: body.active !== false, order: Number(body.order) || 0 }), { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to create sponsor." }, { status: 400 });
  }
}

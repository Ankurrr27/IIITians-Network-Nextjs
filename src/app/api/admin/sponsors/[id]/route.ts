import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Sponsor from "@/models/Sponsor";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";

async function guard(request: NextRequest) { const admin = requireAdmin(request); return isNextResponse(admin) ? admin : null; }

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(request); if (denied) return denied;
  await connectDB();
  const body = await request.json();
  const { id } = await params;
  const sponsor = await Sponsor.findByIdAndUpdate(id, { $set: body }, { returnDocument: "after", runValidators: true });
  return sponsor ? NextResponse.json(sponsor) : NextResponse.json({ message: "Sponsor not found." }, { status: 404 });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(request); if (denied) return denied;
  await connectDB();
  const { id } = await params;
  await Sponsor.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}

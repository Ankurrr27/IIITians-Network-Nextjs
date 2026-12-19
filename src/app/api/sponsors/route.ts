import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Sponsor from "@/models/Sponsor";

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json(await Sponsor.find({ active: true }).sort({ order: 1, name: 1 }).lean());
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load sponsors." }, { status: 500 });
  }
}

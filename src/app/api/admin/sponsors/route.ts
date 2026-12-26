import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Sponsor from "@/models/Sponsor";
import { isNextResponse, requireAdmin } from "@/lib/requireAdmin";
import { uploadToCloudinary } from "@/lib/cloudinary";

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
    const isMultipart = (request.headers.get("content-type") || "").includes("multipart/form-data");
    let name = "";
    let logoUrl = "";
    let website = "";
    let description = "";
    let order = 0;

    if (isMultipart) {
      const formData = await request.formData();
      const text = (key: string) => {
        const value = formData.get(key);
        return typeof value === "string" ? value.trim() : "";
      };
      name = text("name");
      logoUrl = text("logoUrl");
      website = text("website");
      description = text("description");
      order = Number(text("order")) || 0;
      const logo = formData.get("logo");
      if (logo instanceof File && logo.size > 0) {
        const result = await uploadToCloudinary(Buffer.from(await logo.arrayBuffer()), { folder: "iiitians/sponsors" });
        logoUrl = result.secure_url;
      }
    } else {
      const body = await request.json();
      name = typeof body.name === "string" ? body.name.trim() : "";
      logoUrl = typeof body.logoUrl === "string" ? body.logoUrl.trim() : "";
      website = typeof body.website === "string" ? body.website.trim() : "";
      description = typeof body.description === "string" ? body.description.trim() : "";
      order = Number(body.order) || 0;
    }

    if (!name || !logoUrl) return NextResponse.json({ message: "Sponsor name and logo image are required." }, { status: 400 });
    return NextResponse.json(await Sponsor.create({ name, logoUrl, website, description, active: true, order }), { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to create sponsor." }, { status: 400 });
  }
}

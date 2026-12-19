import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Alumni from "@/models/Alumni";
import TeamMember from "@/models/TeamMember";
import type { IAlumniDocument } from "@/models/Alumni";
import { deleteFromCloudinary, uploadToCloudinary } from "@/lib/cloudinary";
import { normalizeProfileFields } from "@/lib/dataNormalization";
import { verifyLegacyProfileToken } from "@/lib/auth";

function getToken(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
}

async function serializeProfile(profile: IAlumniDocument) {
  const serialized = profile.toObject();
  if (profile.legacyType === "team_member" && profile.sourceTeamMemberId) {
    const teamMember = await TeamMember.findById(profile.sourceTeamMemberId).select("photo").lean();
    if (teamMember?.photo?.url) serialized.photo = teamMember.photo;
  }
  return serialized;
}

async function findOwnedProfile(req: NextRequest) {
  const token = getToken(req);
  const decoded = token ? verifyLegacyProfileToken(token) : null;
  if (!decoded) return null;

  const profile = await Alumni.findById(decoded.id);
  if (
    !profile ||
    profile.email.trim().toLowerCase() !== decoded.email
  ) {
    return null;
  }

  return profile;
}

export async function GET(req: NextRequest) {
  try {
    const token = getToken(req);
    if (!token || !verifyLegacyProfileToken(token)) {
      return NextResponse.json({ message: "Sign in with Google to access your legacy profile." }, { status: 401 });
    }

    await connectDB();
    const profile = await findOwnedProfile(req);
    if (!profile) {
      return NextResponse.json({ message: "The legacy profile could not be found." }, { status: 404 });
    }

    return NextResponse.json({ profile: await serializeProfile(profile) });
  } catch (error: unknown) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Could not load the legacy profile." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = getToken(req);
    if (!token || !verifyLegacyProfileToken(token)) {
      return NextResponse.json({ message: "Sign in with Google to update your legacy profile." }, { status: 401 });
    }

    await connectDB();
    const profile = await findOwnedProfile(req);
    if (!profile) {
      return NextResponse.json({ message: "The legacy profile could not be found." }, { status: 404 });
    }

    const formData = await req.formData();
    const getText = (key: string) => {
      const value = formData.get(key);
      return typeof value === "string" ? value.trim() : "";
    };
    const graduationYearText = getText("graduationYear");
    const graduationYear = graduationYearText ? Number(graduationYearText) : undefined;

    const payload = normalizeProfileFields({
      name: getText("name"),
      iiit: getText("iiit"),
      ...(graduationYear !== undefined ? { graduationYear } : {}),
      generation: getText("generation"),
      branch: getText("branch"),
      networkPost: getText("networkPost"),
      currentRole: getText("currentRole"),
      currentCompany: getText("currentCompany"),
      location: getText("location"),
      linkedin: getText("linkedin"),
      instagram: getText("instagram"),
      twitter: getText("twitter"),
      bio: getText("bio"),
      contribution: getText("contribution"),
    });

    if (!payload.name || !payload.iiit) {
      return NextResponse.json({ message: "Name and college are required." }, { status: 400 });
    }
    const updatedGraduationYear = payload.graduationYear;
    if (
      profile.legacyType !== "team_member" &&
      (!payload.generation ||
        !payload.branch ||
        typeof updatedGraduationYear !== "number" ||
        !Number.isInteger(updatedGraduationYear) ||
        updatedGraduationYear < 2000 ||
        updatedGraduationYear > 2100)
    ) {
      return NextResponse.json(
        { message: "Enter your batch, branch, and a valid graduation year." },
        { status: 400 }
      );
    }

    const photoFile = formData.get("photo");
    let uploadedPhoto: { public_id: string; url: string } | undefined;
    if (photoFile instanceof File && photoFile.size > 0) {
      if (!photoFile.type.startsWith("image/")) {
        return NextResponse.json({ message: "Choose an image file for your profile photo." }, { status: 400 });
      }
      if (photoFile.size > 8 * 1024 * 1024) {
        return NextResponse.json({ message: "Profile photos must be 8 MB or smaller." }, { status: 413 });
      }
      const result = await uploadToCloudinary(Buffer.from(await photoFile.arrayBuffer()), {
        folder: "iiitians/alumni",
      });
      uploadedPhoto = { public_id: result.public_id, url: result.secure_url };
    }

    const updated = await Alumni.findOneAndUpdate(
      { _id: profile._id, email: profile.email },
      { ...payload, ...(uploadedPhoto ? { photo: uploadedPhoto } : {}) },
      { returnDocument: "after", runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "The legacy profile could not be updated." }, { status: 404 });
    }

    if (
      uploadedPhoto &&
      profile.legacyType !== "team_member" &&
      profile.photo?.public_id
    ) {
      try {
        await deleteFromCloudinary(profile.photo.public_id);
      } catch (error) {
        console.error("Could not remove the previous legacy profile photo:", error);
      }
    }

    return NextResponse.json({
      message: "Legacy profile updated successfully.",
      profile: await serializeProfile(updated),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Could not update the legacy profile." },
      { status: 500 }
    );
  }
}

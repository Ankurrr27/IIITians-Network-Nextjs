import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import bcrypt from "bcryptjs";
import { requireAdmin, isNextResponse } from "@/lib/requireAdmin";
import { createAdminLog } from "@/lib/adminLog";

function sanitizeAdmin(admin: InstanceType<typeof Admin>) {
  return { id: admin._id, name: admin.name || "", email: admin.email, role: admin.role, lastLogin: admin.lastLogin, createdAt: admin.createdAt };
}

async function ensureAdminRole(admin: InstanceType<typeof Admin>) {
  const allAdmins = await Admin.find().select("_id role createdAt").sort({ createdAt: 1, _id: 1 });
  const hasSuperAdmin = allAdmins.some((e) => e.role === "super_admin");
  const oldest = allAdmins[0];
  const shouldBeSuperAdmin = !hasSuperAdmin && oldest && String(oldest._id) === String(admin._id);
  if (admin.role === "super_admin") return admin;
  const nextRole = shouldBeSuperAdmin ? "super_admin" : admin.role || "admin";
  if (admin.role !== nextRole) { admin.role = nextRole as "super_admin" | "admin"; await admin.save(); }
  return admin;
}

async function getAuthorizedSuperAdmin(adminId: string) {
  const current = await Admin.findById(adminId);
  if (!current) return null;
  const resolved = await ensureAdminRole(current);
  return resolved.role === "super_admin" ? resolved : null;
}

// GET /api/admin — list all (super admin only)
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const superAdmin = await getAuthorizedSuperAdmin(payload.id);
    if (!superAdmin) return NextResponse.json({ message: "Only a super admin can view admins" }, { status: 403 });
    const admins = await Admin.find().select("-password").sort({ role: 1, createdAt: 1 });
    await Promise.all(admins.map(ensureAdminRole));
    return NextResponse.json(admins.map(sanitizeAdmin));
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

// POST /api/admin — create admin
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const normalized = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (
      !normalized ||
      normalized.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    ) {
      return NextResponse.json({ message: "Enter a valid admin email" }, { status: 400 });
    }
    if (password.trim().length < 12 || Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json(
        { message: "Passwords must be at least 12 characters and no more than 72 bytes" },
        { status: 400 }
      );
    }
    if (name.length > 80) {
      return NextResponse.json({ message: "Admin names must be 80 characters or fewer" }, { status: 400 });
    }

    const adminsCount = await Admin.countDocuments();
    let actorId: string | undefined;
    let role: "super_admin" | "admin";
    if (adminsCount === 0) {
      const providedSetupKey =
        req.headers.get("x-admin-setup-key") ||
        (typeof body.setupKey === "string" ? body.setupKey : "");
      if (!process.env.ADMIN_SETUP_KEY || providedSetupKey !== process.env.ADMIN_SETUP_KEY) {
        return NextResponse.json(
          { message: "A valid admin setup key is required for initial setup" },
          { status: 403 }
        );
      }
      role = "super_admin";
    } else {
      const payload = requireAdmin(req);
      if (isNextResponse(payload)) return payload;
      actorId = payload.id;
      const superAdmin = await getAuthorizedSuperAdmin(payload.id);
      if (!superAdmin) {
        return NextResponse.json(
          { message: "Only a super admin can create admin accounts" },
          { status: 403 }
        );
      }
      if (body.role !== undefined && body.role !== "admin" && body.role !== "super_admin") {
        return NextResponse.json({ message: "Invalid admin role" }, { status: 400 });
      }
      role = body.role ?? "admin";
    }

    const exists = await Admin.findOne({ email: normalized });
    if (exists) return NextResponse.json({ message: "Admin already exists" }, { status: 409 });

    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await Admin.create({ name: name || undefined, email: normalized, password: hashedPassword, role });
    await createAdminLog({
      adminId: actorId || String(admin._id),
      action: "ADMIN_CREATED",
      targetResource: "Admin",
      targetId: String(admin._id),
      details: `Created admin account ${admin.email}.`,
    });
    return NextResponse.json({ message: "Admin created", admin: sanitizeAdmin(admin) }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

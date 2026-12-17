import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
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

// PATCH /api/admin/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid admin ID" }, { status: 400 });
    }

    const superAdmin = await getAuthorizedSuperAdmin(payload.id);
    if (!superAdmin) return NextResponse.json({ message: "Only a super admin can edit admins" }, { status: 403 });

    const target = await Admin.findById(id);
    if (!target) return NextResponse.json({ message: "Admin not found" }, { status: 404 });
    if (target.role !== "admin" || String(target._id) === String(superAdmin._id)) {
      return NextResponse.json(
        { message: "You can only manage other admin accounts" },
        { status: 400 }
      );
    }

    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
    }

    const normalized = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    const nextPassword = typeof body.password === "string" ? body.password.trim() : "";

    if (
      !normalized ||
      normalized.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    ) {
      return NextResponse.json({ message: "Enter a valid admin email" }, { status: 400 });
    }
    if (body.password !== undefined && typeof body.password !== "string") {
      return NextResponse.json({ message: "Password must be text" }, { status: 400 });
    }
    if (body.name !== undefined && (typeof body.name !== "string" || (name?.length ?? 0) > 80)) {
      return NextResponse.json({ message: "Admin name must be text and 80 characters or fewer" }, { status: 400 });
    }
    if (
      nextPassword &&
      (nextPassword.trim().length < 12 || Buffer.byteLength(nextPassword, "utf8") > 72)
    ) {
      return NextResponse.json(
        { message: "New passwords must be at least 12 characters and no more than 72 bytes" },
        { status: 400 }
      );
    }
    if (body.role !== undefined && body.role !== "admin") {
      return NextResponse.json(
        { message: "Admin roles cannot be changed here" },
        { status: 400 }
      );
    }

    const duplicate = await Admin.findOne({ email: normalized, _id: { $ne: target._id } });
    if (duplicate) return NextResponse.json({ message: "Admin email already exists" }, { status: 409 });

    target.email = normalized;
    if (name !== undefined) target.name = name || undefined;
    if (body.role) target.role = body.role;
    if (nextPassword) target.password = await bcrypt.hash(nextPassword, 10);
    await target.save();
    await ensureAdminRole(target);
    await createAdminLog({
      adminId: payload.id,
      action: "ADMIN_UPDATED",
      targetResource: "Admin",
      targetId: id,
      details: `Updated admin account ${target.email}${nextPassword ? " and reset its password" : ""}.`,
    });

    return NextResponse.json({ message: "Admin updated successfully", admin: sanitizeAdmin(target) });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid admin ID" }, { status: 400 });
    }

    const superAdmin = await getAuthorizedSuperAdmin(payload.id);
    if (!superAdmin) return NextResponse.json({ message: "Only a super admin can remove admins" }, { status: 403 });
    if (String(id) === String(superAdmin._id))
      return NextResponse.json({ message: "You cannot remove your own admin account" }, { status: 400 });

    const target = await Admin.findById(id);
    if (!target) return NextResponse.json({ message: "Admin not found" }, { status: 404 });
    if (target.role === "super_admin")
      return NextResponse.json({ message: "Remove or transfer super admin access manually instead" }, { status: 400 });

    await Admin.findByIdAndDelete(id);
    await createAdminLog({
      adminId: payload.id,
      action: "ADMIN_REMOVED",
      targetResource: "Admin",
      targetId: id,
      details: `Removed admin account ${target.email}.`,
    });
    return NextResponse.json({ message: "Admin removed successfully" });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

import Admin from "@/models/Admin";
import { signToken } from "@/lib/auth";

export async function createAdminSession(admin: InstanceType<typeof Admin>) {
  const allAdmins = await Admin.find()
    .select("_id role createdAt")
    .sort({ createdAt: 1, _id: 1 });

  const hasSuperAdmin = allAdmins.some((entry) => entry.role === "super_admin");
  const oldest = allAdmins[0];
  const shouldBeSuperAdmin =
    !hasSuperAdmin && oldest && String(oldest._id) === String(admin._id);

  if (admin.role !== "super_admin") {
    const nextRole = shouldBeSuperAdmin ? "super_admin" : admin.role || "admin";
    if (admin.role !== nextRole) {
      admin.role = nextRole as "super_admin" | "admin";
      await admin.save();
    }
  }

  const token = signToken({ id: String(admin._id), role: admin.role });
  admin.lastLogin = new Date();
  await admin.save();

  return {
    token,
    admin: {
      id: admin._id,
      email: admin.email,
      role: admin.role,
      lastLogin: admin.lastLogin,
      createdAt: admin.createdAt,
    },
  };
}

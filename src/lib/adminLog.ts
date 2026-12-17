import connectDB from "@/lib/mongoose";
import Admin from "@/models/Admin";
import AdminLog from "@/models/AdminLog";

export interface CreateAdminLogArgs {
  adminId: string;
  action: string;
  targetResource: string;
  targetId?: string;
  details?: string;
  adminName?: string;
  adminEmail?: string;
}

export async function createAdminLog(args: CreateAdminLogArgs) {
  await connectDB();
  const admin = await Admin.findById(args.adminId).select("name email").lean();
  const adminEmail = args.adminEmail || admin?.email;
  if (!adminEmail) throw new Error("Could not resolve the admin identity for the audit log.");
  const adminName = args.adminName || admin?.name?.trim() || adminEmail;

  return AdminLog.create({
    adminId: args.adminId,
    adminName,
    adminEmail,
    action: args.action,
    targetResource: args.targetResource,
    targetId: args.targetId,
    details: args.details,
  });
}

import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAdminLogDocument extends Document {
  adminId: mongoose.Types.ObjectId;
  adminName: string;
  adminEmail: string;
  action: string;
  targetResource: string;
  targetId?: string;
  details?: string;
  createdAt?: Date;
}

const adminLogSchema = new Schema<IAdminLogDocument>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "Admin", required: true, immutable: true },
    adminName: { type: String, required: true, trim: true, immutable: true },
    adminEmail: { type: String, required: true, trim: true, immutable: true },
    action: { type: String, required: true, trim: true, immutable: true },
    targetResource: { type: String, required: true, trim: true, immutable: true },
    targetId: { type: String, immutable: true },
    details: { type: String, trim: true, immutable: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

adminLogSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Admin audit logs are append-only.");
});

for (const operation of [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "replaceOne",
  "findOneAndReplace",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
] as const) {
  adminLogSchema.pre(operation, async function () {
    throw new Error("Admin audit logs are append-only.");
  });
}

const AdminLog: Model<IAdminLogDocument> =
  mongoose.models.AdminLog || mongoose.model<IAdminLogDocument>("AdminLog", adminLogSchema);

export default AdminLog;

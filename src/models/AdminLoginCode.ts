import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAdminLoginCodeDocument extends Document {
  email: string;
  purpose: "sign_in" | "password_reset";
  codeHash: string;
  expiresAt: Date;
  attemptsRemaining: number;
  lastSentAt: Date;
}

const adminLoginCodeSchema = new Schema<IAdminLoginCodeDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ["sign_in", "password_reset"], default: "sign_in", required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    attemptsRemaining: { type: Number, required: true, default: 5 },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true }
);

const AdminLoginCode: Model<IAdminLoginCodeDocument> =
  mongoose.models.AdminLoginCode ||
  mongoose.model<IAdminLoginCodeDocument>("AdminLoginCode", adminLoginCodeSchema);

export default AdminLoginCode;

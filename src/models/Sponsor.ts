import mongoose, { Document, Model, Schema } from "mongoose";

export interface ISponsor extends Document {
  name: string;
  logoUrl: string;
  website?: string;
  description?: string;
  active: boolean;
  order: number;
}

const sponsorSchema = new Schema<ISponsor>({
  name: { type: String, required: true, trim: true },
  logoUrl: { type: String, required: true, trim: true },
  website: { type: String, trim: true, default: "" },
  description: { type: String, trim: true, default: "" },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

const Sponsor: Model<ISponsor> = mongoose.models.Sponsor || mongoose.model<ISponsor>("Sponsor", sponsorSchema);
export default Sponsor;

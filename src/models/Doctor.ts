import { Schema, models, model, Types } from "mongoose";
import { SPECIALIZATIONS } from "@/lib/constants";
export { SPECIALIZATIONS, DAYS_OF_WEEK } from "@/lib/constants";

export interface IDoctor {
  _id: string;
  name: string;
  specialization: string;
  email: string;
  availability: string[];
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    name: { type: String, required: true, trim: true },
    specialization: { type: String, required: true, enum: SPECIALIZATIONS },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    availability: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default models.Doctor || model<IDoctor>("Doctor", DoctorSchema);

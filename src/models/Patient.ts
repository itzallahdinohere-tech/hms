import { Schema, models, model, Types } from "mongoose";

export interface IPatient {
  _id: string;
  fullName: string;
  dob: Date;
  gender: "male" | "female" | "other";
  contactNumber: string;
  medicalHistory?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const PatientSchema = new Schema<IPatient>(
  {
    fullName: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    contactNumber: { type: String, required: true },
    medicalHistory: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

PatientSchema.index({ fullName: "text", contactNumber: "text" });

export default models.Patient || model<IPatient>("Patient", PatientSchema);

import { Schema, models, model, Types } from "mongoose";

export interface IAppointment {
  _id: string;
  patient: Types.ObjectId;
  doctor: Types.ObjectId;
  date: Date;
  time: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  notes?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
      default: "Pending",
    },
    notes: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default models.Appointment || model<IAppointment>("Appointment", AppointmentSchema);

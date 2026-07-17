import { notFound } from "next/navigation";
import dbConnect from "@/lib/dbConnect";
import Appointment from "@/models/Appointment";
import "@/models/Patient";
import "@/models/Doctor";
import AppointmentForm from "@/components/AppointmentForm";

export default async function EditAppointmentPage({ params }: { params: { id: string } }) {
  await dbConnect();
  const appointment = await (Appointment as any).findById(params.id)
    .populate("patient")
    .populate("doctor")
    .lean();

  if (!appointment) notFound();

  const a = appointment as any;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Appointment</h1>
      <AppointmentForm
        appointmentId={params.id}
        initialValues={{
          patient: a.patient._id.toString(),
          doctor: a.doctor._id.toString(),
          date: new Date(a.date).toISOString().substring(0, 10),
          time: a.time,
          status: a.status,
          notes: a.notes || "",
          patientLabel: `${a.patient.fullName} (${a.patient.contactNumber})`,
          doctorLabel: a.doctor.name,
        }}
      />
    </div>
  );
}

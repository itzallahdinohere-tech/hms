import { notFound } from "next/navigation";
import dbConnect from "@/lib/dbConnect";
import Patient from "@/models/Patient";
import PatientForm from "@/components/PatientForm";

export default async function EditPatientPage({ params }: { params: { id: string } }) {
  await dbConnect();
  const patient = await (Patient as any).findById(params.id).lean();
  if (!patient) notFound();

  const p = patient as any;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Patient</h1>
      <PatientForm
        patientId={params.id}
        initialValues={{
          fullName: p.fullName,
          dob: new Date(p.dob).toISOString().substring(0, 10),
          gender: p.gender,
          contactNumber: p.contactNumber,
          medicalHistory: p.medicalHistory || "",
        }}
      />
    </div>
  );
}

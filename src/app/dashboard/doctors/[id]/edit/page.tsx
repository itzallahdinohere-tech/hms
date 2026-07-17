import { notFound } from "next/navigation";
import dbConnect from "@/lib/dbConnect";
import Doctor from "@/models/Doctor";
import DoctorForm from "@/components/DoctorForm";

export default async function EditDoctorPage({ params }: { params: { id: string } }) {
  await dbConnect();
  const doctor = await (Doctor as any).findById(params.id).lean();
  if (!doctor) notFound();

  const d = doctor as any;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Edit Doctor</h1>
      <DoctorForm
        doctorId={params.id}
        initialValues={{
          name: d.name,
          specialization: d.specialization,
          email: d.email,
          availability: d.availability || [],
        }}
      />
    </div>
  );
}

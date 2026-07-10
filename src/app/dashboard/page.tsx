import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Patient from "@/models/Patient";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  await dbConnect();

  const [patientCount, doctorCount, appointmentCount, pendingCount] = await Promise.all([
    Patient.countDocuments(),
    Doctor.countDocuments(),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: "Pending" }),
  ]);

  const isAdmin = session?.user.role === "admin";

  const stats = [
    { label: "Total Appointments", value: appointmentCount, href: "/dashboard/appointments" },
    { label: "Pending Appointments", value: pendingCount, href: "/dashboard/appointments?status=Pending" },
    { label: "Patients", value: patientCount, href: "/dashboard/patients", adminOnly: true },
    { label: "Doctors", value: doctorCount, href: "/dashboard/doctors", adminOnly: true },
  ];

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">
        Welcome, {session?.user.name?.split(" ")[0] || "there"}
      </h1>
      <p className="mb-8 text-sm text-gray-500">
        You are signed in as <span className="font-medium capitalize">{session?.user.role}</span>.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats
          .filter((s) => !s.adminOnly || isAdmin)
          .map((stat) => (
            <Link key={stat.label} href={stat.href} className="card transition hover:shadow-md">
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold text-primary-700">{stat.value}</p>
            </Link>
          ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/dashboard/appointments/new" className="btn-primary">
          + Book Appointment
        </Link>
        {isAdmin && (
          <>
            <Link href="/dashboard/patients/new" className="btn-secondary">
              + Register Patient
            </Link>
            <Link href="/dashboard/doctors/new" className="btn-secondary">
              + Onboard Doctor
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

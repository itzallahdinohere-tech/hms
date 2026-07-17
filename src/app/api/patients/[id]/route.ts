import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Patient from "@/models/Patient";
import Appointment from "@/models/Appointment";
import { patientSchema } from "@/lib/validations";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const patient = await (Patient as any).findById(params.id).lean();
  if (!patient) return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  return NextResponse.json({ data: patient });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
  }

  await dbConnect();

  const body = await req.json();
  const parsed = patientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const patient = await (Patient as any).findByIdAndUpdate(params.id, parsed.data, {
    new: true,
    runValidators: true,
  });

  if (!patient) return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  return NextResponse.json({ data: patient });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
  }

  await dbConnect();

  const inUse = await Appointment.exists({ patient: params.id });
  if (inUse) {
    return NextResponse.json(
      { error: "Cannot delete: patient has existing appointments" },
      { status: 409 }
    );
  }

  const deleted = await (Patient as any).findByIdAndDelete(params.id);
  if (!deleted) return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  return NextResponse.json({ data: { id: params.id } });
}

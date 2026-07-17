import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";
import { doctorSchema } from "@/lib/validations";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const doctor = await (Doctor as any).findById(params.id).lean();
  if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });

  return NextResponse.json({ data: doctor });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
  }

  await dbConnect();

  const body = await req.json();
  const parsed = doctorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const duplicate = await (Doctor as any).findOne({
    email: parsed.data.email.toLowerCase(),
    _id: { $ne: params.id },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: "Validation failed", issues: { email: ["This email is already registered to another doctor"] } },
      { status: 409 }
    );
  }

  const doctor = await (Doctor as any).findByIdAndUpdate(
    params.id,
    { ...parsed.data, email: parsed.data.email.toLowerCase() },
    { new: true, runValidators: true }
  );

  if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });

  return NextResponse.json({ data: doctor });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
  }

  await dbConnect();

  const inUse = await Appointment.exists({ doctor: params.id });
  if (inUse) {
    return NextResponse.json(
      { error: "Cannot delete: doctor has existing appointments" },
      { status: 409 }
    );
  }

  const deleted = await (Doctor as any).findByIdAndDelete(params.id);
  if (!deleted) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });

  return NextResponse.json({ data: { id: params.id } });
}

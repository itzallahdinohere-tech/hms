import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Appointment from "@/models/Appointment";
import "@/models/Patient";
import "@/models/Doctor";
import { appointmentSchema } from "@/lib/validations";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();

  const appointment = await Appointment.findById(params.id)
    .populate<{ patient: any }>("patient")
    .populate<{ doctor: any }>("doctor")
    .lean()
    .exec();

  if (!appointment) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  return NextResponse.json({ data: appointment });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();

  const body = await req.json();
  const parsed = appointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const appointment = await Appointment.findByIdAndUpdate(params.id, parsed.data, {
    new: true,
    runValidators: true,
  });

  if (!appointment) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  return NextResponse.json({ data: appointment });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  // Allows quick partial updates, e.g. status change only
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const body = await req.json();

  const allowed = ["status", "date", "time", "notes"];
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  const appointment = await Appointment.findByIdAndUpdate(params.id, update, {
    new: true,
    runValidators: true,
  });

  if (!appointment) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  return NextResponse.json({ data: appointment });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
  }

  await dbConnect();
  const deleted = await Appointment.findByIdAndDelete(params.id);
  if (!deleted) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  return NextResponse.json({ data: { id: params.id } });
}
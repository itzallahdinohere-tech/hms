import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Appointment from "@/models/Appointment";
import "@/models/Patient";
import "@/models/Doctor";
import { appointmentSchema } from "@/lib/validations";

// GET /api/appointments?search=&status=&doctor=&page=&limit=&sortBy=&sortDir=
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const doctorId = searchParams.get("doctor") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const sortBy = searchParams.get("sortBy") || "date";
  const sortDir = searchParams.get("sortDir") === "asc" ? 1 : -1;

  const match: any = {};
  if (status) match.status = status;
  if (doctorId) match.doctor = doctorId;

  const pipeline: any[] = [
    { $match: match },
    {
      $lookup: {
        from: "patients",
        localField: "patient",
        foreignField: "_id",
        as: "patient",
      },
    },
    { $unwind: "$patient" },
    {
      $lookup: {
        from: "doctors",
        localField: "doctor",
        foreignField: "_id",
        as: "doctor",
      },
    },
    { $unwind: "$doctor" },
  ];

  if (search) {
    pipeline.push({
      $match: {
        $or: [
          { "patient.fullName": { $regex: search, $options: "i" } },
          { "doctor.name": { $regex: search, $options: "i" } },
        ],
      },
    });
  }

  const countPipeline = [...pipeline, { $count: "total" }];
  const countResult = await Appointment.aggregate(countPipeline);
  const total = countResult[0]?.total || 0;

  const sortField =
    sortBy === "patient"
      ? "patient.fullName"
      : sortBy === "doctor"
        ? "doctor.name"
        : sortBy === "status"
          ? "status"
          : "date";

  pipeline.push({ $sort: { [sortField]: sortDir } });
  pipeline.push({ $skip: (page - 1) * limit });
  pipeline.push({ $limit: limit });

  const appointments = await Appointment.aggregate(pipeline);

  return NextResponse.json({
    data: appointments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  });
}

// POST /api/appointments (staff or admin)
export async function POST(req: NextRequest) {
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

  const appointment = await (Appointment as any).create({
    ...parsed.data,
    createdBy: session.user.id,
  });

  return NextResponse.json({ data: appointment }, { status: 201 });
}

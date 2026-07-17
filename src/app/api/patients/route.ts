import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Patient from "@/models/Patient";
import { patientSchema } from "@/lib/validations";

// GET /api/patients?search=&page=&limit=
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const all = searchParams.get("all"); // used by dropdowns to skip pagination

  const query: any = {};
  if (search) {
    query.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { contactNumber: { $regex: search, $options: "i" } },
    ];
  }

  if (all === "true") {
    const patients = await (Patient as any).find(query).sort({ fullName: 1 }).lean();
    return NextResponse.json({ data: patients });
  }

  const total = await (Patient as any).countDocuments(query);
  const patients = await (Patient as any).find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return NextResponse.json({
    data: patients,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  });
}

// POST /api/patients (admin only - also enforced in middleware)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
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

  const patient = await (Patient as any).create({
    ...parsed.data,
    createdBy: session.user.id,
  });

  return NextResponse.json({ data: patient }, { status: 201 });
}

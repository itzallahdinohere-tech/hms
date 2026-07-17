import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Doctor from "@/models/Doctor";
import { doctorSchema } from "@/lib/validations";

// GET /api/doctors?search=&specialization=&page=&limit=&all=true
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const specialization = searchParams.get("specialization") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const all = searchParams.get("all");

  const query: any = {};
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  if (specialization) {
    query.specialization = specialization;
  }

  if (all === "true") {
    const doctors = await (Doctor as any).find(query).sort({ name: 1 }).lean();
    return NextResponse.json({ data: doctors });
  }

  const total = await (Doctor as any).countDocuments(query);
  const doctors = await (Doctor as any).find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return NextResponse.json({
    data: doctors,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  });
}

// POST /api/doctors (admin only)
export async function POST(req: NextRequest) {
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

  const existing = await (Doctor as any).findOne({ email: parsed.data.email.toLowerCase() });
  if (existing) {
    return NextResponse.json(
      { error: "Validation failed", issues: { email: ["This email is already registered to another doctor"] } },
      { status: 409 }
    );
  }

  const doctor = await (Doctor as any).create({
    ...parsed.data,
    email: parsed.data.email.toLowerCase(),
    createdBy: session.user.id,
  });

  return NextResponse.json({ data: doctor }, { status: 201 });
}

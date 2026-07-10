import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

const ADMIN_ONLY_PREFIXES = ["/dashboard/doctors", "/dashboard/patients"];

// Any /api mutation (POST/PUT/PATCH/DELETE) to doctors/patients is admin-only.
const ADMIN_ONLY_API_PREFIXES = ["/api/doctors", "/api/patients"];

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;
    const role = token?.role;

    // Restrict page routes: /dashboard/doctors, /dashboard/patients (all sub-routes)
    if (ADMIN_ONLY_PREFIXES.some((p) => pathname.startsWith(p))) {
      if (role !== "admin") {
        const url = req.nextUrl.clone();
        url.pathname = "/dashboard";
        url.searchParams.set("error", "forbidden");
        return NextResponse.redirect(url);
      }
    }

    // Restrict mutating API calls on doctors/patients to admin only.
    if (ADMIN_ONLY_API_PREFIXES.some((p) => pathname.startsWith(p))) {
      const method = req.method.toUpperCase();
      if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && role !== "admin") {
        return NextResponse.json(
          { error: "Forbidden: admin access required" },
          { status: 403 }
        );
      }
    }

    // Appointment mutations require an authenticated user (staff or admin) - already
    // guaranteed by withAuth below, but block cancellation/edit of doctor/patient refs
    // from unauthenticated calls too.

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/patients/:path*",
    "/api/doctors/:path*",
    "/api/appointments/:path*",
  ],
};

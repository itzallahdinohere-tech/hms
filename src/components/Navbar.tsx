"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

export default function Navbar({
  role,
  name,
}: {
  role: "admin" | "staff";
  name: string;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard", show: true },
    { href: "/dashboard/appointments", label: "Appointments", show: true },
    { href: "/dashboard/patients", label: "Patients", show: role === "admin" },
    { href: "/dashboard/doctors", label: "Doctors", show: role === "admin" },
  ];

  return (
    <nav className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <span className="text-lg font-bold text-primary-700">HMS</span>
          <div className="hidden gap-1 sm:flex">
            {links
              .filter((l) => l.show)
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    pathname === link.href
                      ? "bg-primary-50 text-primary-700"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-gray-600 sm:inline">
            {name} <span className="text-xs uppercase text-gray-400">({role})</span>
          </span>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="btn-secondary text-xs"
          >
            Sign Out
          </button>
        </div>
      </div>
      <div className="flex gap-1 overflow-x-auto border-t border-gray-100 px-4 py-2 sm:hidden">
        {links
          .filter((l) => l.show)
          .map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                pathname === link.href
                  ? "bg-primary-50 text-primary-700"
                  : "text-gray-600"
              }`}
            >
              {link.label}
            </Link>
          ))}
      </div>
    </nav>
  );
}

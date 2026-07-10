"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import Pagination from "@/components/Pagination";

interface AppointmentRow {
  _id: string;
  patient: { _id: string; fullName: string };
  doctor: { _id: string; name: string; specialization: string };
  date: string;
  time: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
}

const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700",
  Confirmed: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
  Completed: "bg-gray-200 text-gray-700",
};

function AppointmentsTable() {
  const { data: session } = useSession();
  const isAdmin = session?.user.role === "admin";
  const searchParams = useSearchParams();
  const router = useRouter();

  const [rows, setRows] = useState<AppointmentRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<"date" | "patient" | "doctor" | "status">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AppointmentRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: "10",
        sortBy,
        sortDir,
      });
      const res = await fetch(`/api/appointments?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load appointments");
      setRows(json.data);
      setTotalPages(json.pagination.totalPages);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, page, sortBy, sortDir]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  function toggleSort(field: typeof sortBy) {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/appointments/${deleteTarget._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete appointment");
      setDeleteTarget(null);
      fetchAppointments();
    } catch (e: any) {
      setDeleteError(e.message);
    } finally {
      setDeleting(false);
    }
  }

  const SortIcon = ({ field }: { field: typeof sortBy }) =>
    sortBy === field ? <span className="ml-1">{sortDir === "asc" ? "▲" : "▼"}</span> : null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <Link href="/dashboard/appointments/new" className="btn-primary">
          + Book Appointment
        </Link>
      </div>

      <div className="card">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by patient or doctor name..."
            className="input-field max-w-sm"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
          <select
            className="input-field max-w-xs"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
              router.replace("/dashboard/appointments");
            }}
          >
            <option value="">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {error && <p className="error-text mb-3">{error}</p>}
        {deleteError && <p className="error-text mb-3">{deleteError}</p>}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("patient")}>
                  Patient <SortIcon field="patient" />
                </th>
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("doctor")}>
                  Doctor <SortIcon field="doctor" />
                </th>
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("date")}>
                  Date &amp; Time <SortIcon field="date" />
                </th>
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("status")}>
                  Status <SortIcon field="status" />
                </th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    No appointments found.
                  </td>
                </tr>
              ) : (
                rows.map((a) => (
                  <tr key={a._id}>
                    <td className="px-3 py-2 font-medium text-gray-900">
                      {a.patient?.fullName}
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {a.doctor?.name}{" "}
                      <span className="text-xs text-gray-400">({a.doctor?.specialization})</span>
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {new Date(a.date).toLocaleDateString()} at {a.time}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_STYLES[a.status]}`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/appointments/${a._id}/edit`}
                          className="btn-secondary text-xs"
                        >
                          Edit
                        </Link>
                        {isAdmin && (
                          <button
                            className="btn-danger text-xs"
                            onClick={() => setDeleteTarget(a)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmDeleteModal
        open={!!deleteTarget}
        title="Delete appointment"
        description={`Are you sure you want to delete this appointment for ${deleteTarget?.patient?.fullName}? This action cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400">Loading...</p>}>
      <AppointmentsTable />
    </Suspense>
  );
}

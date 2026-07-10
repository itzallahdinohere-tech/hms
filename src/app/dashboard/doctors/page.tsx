"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import Pagination from "@/components/Pagination";
import { SPECIALIZATIONS } from "@/lib/constants";

interface Doctor {
  _id: string;
  name: string;
  specialization: string;
  email: string;
  availability: string[];
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search,
        specialization,
        page: String(page),
        limit: "10",
      });
      const res = await fetch(`/api/doctors?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load doctors");
      setDoctors(json.data);
      setTotalPages(json.pagination.totalPages);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, specialization, page]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/doctors/${deleteTarget._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete doctor");
      setDeleteTarget(null);
      fetchDoctors();
    } catch (e: any) {
      setDeleteError(e.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Doctors</h1>
        <Link href="/dashboard/doctors/new" className="btn-primary">
          + Onboard Doctor
        </Link>
      </div>

      <div className="card">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by name or email..."
            className="input-field max-w-sm"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
          <select
            className="input-field max-w-xs"
            value={specialization}
            onChange={(e) => {
              setPage(1);
              setSpecialization(e.target.value);
            }}
          >
            <option value="">All specializations</option>
            {SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="error-text mb-3">{error}</p>}
        {deleteError && <p className="error-text mb-3">{deleteError}</p>}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Specialization</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Availability</th>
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
              ) : doctors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    No doctors found.
                  </td>
                </tr>
              ) : (
                doctors.map((d) => (
                  <tr key={d._id}>
                    <td className="px-3 py-2 font-medium text-gray-900">{d.name}</td>
                    <td className="px-3 py-2 text-gray-600">{d.specialization}</td>
                    <td className="px-3 py-2 text-gray-600">{d.email}</td>
                    <td className="px-3 py-2 text-gray-600">
                      {d.availability?.join(", ") || "-"}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/doctors/${d._id}/edit`}
                          className="btn-secondary text-xs"
                        >
                          Edit
                        </Link>
                        <button className="btn-danger text-xs" onClick={() => setDeleteTarget(d)}>
                          Delete
                        </button>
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
        title="Delete doctor"
        description={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}

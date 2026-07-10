"use client";

import { useState, FormEvent, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { appointmentSchema } from "@/lib/validations";

interface PatientOption {
  _id: string;
  fullName: string;
  contactNumber: string;
}

interface DoctorOption {
  _id: string;
  name: string;
  specialization: string;
}

interface AppointmentFormValues {
  patient: string;
  doctor: string;
  date: string;
  time: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  notes: string;
}

export default function AppointmentForm({
  initialValues,
  appointmentId,
}: {
  initialValues?: Partial<AppointmentFormValues> & {
    patientLabel?: string;
    doctorLabel?: string;
  };
  appointmentId?: string;
}) {
  const router = useRouter();
  const isEdit = !!appointmentId;

  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [patientSearch, setPatientSearch] = useState(initialValues?.patientLabel || "");
  const [showPatientList, setShowPatientList] = useState(false);
  const [specializationFilter, setSpecializationFilter] = useState("");

  const [values, setValues] = useState<AppointmentFormValues>({
    patient: initialValues?.patient || "",
    doctor: initialValues?.doctor || "",
    date: initialValues?.date || "",
    time: initialValues?.time || "",
    status: initialValues?.status || "Pending",
    notes: initialValues?.notes || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadOptions() {
      setLoadingOptions(true);
      try {
        const [pRes, dRes] = await Promise.all([
          fetch("/api/patients?all=true"),
          fetch("/api/doctors?all=true"),
        ]);
        const pJson = await pRes.json();
        const dJson = await dRes.json();
        setPatients(pJson.data || []);
        setDoctors(dJson.data || []);
      } finally {
        setLoadingOptions(false);
      }
    }
    loadOptions();
  }, []);

  const filteredPatients = useMemo(() => {
    if (!patientSearch) return patients;
    const q = patientSearch.toLowerCase();
    return patients.filter(
      (p) => p.fullName.toLowerCase().includes(q) || p.contactNumber.includes(q)
    );
  }, [patients, patientSearch]);

  const specializations = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialization))).sort(),
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    if (!specializationFilter) return doctors;
    return doctors.filter((d) => d.specialization === specializationFilter);
  }, [doctors, specializationFilter]);

  function selectPatient(p: PatientOption) {
    setValues((v) => ({ ...v, patient: p._id }));
    setPatientSearch(`${p.fullName} (${p.contactNumber})`);
    setShowPatientList(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");

    const parsed = appointmentSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      const flat = parsed.error.flatten().fieldErrors;
      Object.entries(flat).forEach(([key, msgs]) => {
        if (msgs && msgs[0]) fieldErrors[key] = msgs[0];
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch(
        isEdit ? `/api/appointments/${appointmentId}` : "/api/appointments",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        }
      );
      const json = await res.json();

      if (!res.ok) {
        if (json.issues) {
          const fieldErrors: Record<string, string> = {};
          Object.entries(json.issues).forEach(([key, msgs]: [string, any]) => {
            if (msgs && msgs[0]) fieldErrors[key] = msgs[0];
          });
          setErrors(fieldErrors);
        } else {
          setSubmitError(json.error || "Something went wrong");
        }
        return;
      }

      router.push("/dashboard/appointments");
      router.refresh();
    } catch (err: any) {
      setSubmitError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card max-w-2xl space-y-5" noValidate>
      {submitError && <p className="error-text">{submitError}</p>}
      {loadingOptions && <p className="text-sm text-gray-400">Loading patients and doctors...</p>}

      <div className="relative">
        <label className="label-text" htmlFor="patientSearch">
          Patient
        </label>
        <input
          id="patientSearch"
          className={`input-field ${errors.patient ? "input-error" : ""}`}
          placeholder="Search patient by name or contact number..."
          value={patientSearch}
          onChange={(e) => {
            setPatientSearch(e.target.value);
            setValues((v) => ({ ...v, patient: "" }));
            setShowPatientList(true);
          }}
          onFocus={() => setShowPatientList(true)}
          onBlur={() => setTimeout(() => setShowPatientList(false), 150)}
        />
        {errors.patient && <p className="error-text">{errors.patient}</p>}
        {showPatientList && filteredPatients.length > 0 && (
          <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg">
            {filteredPatients.slice(0, 20).map((p) => (
              <li
                key={p._id}
                className="cursor-pointer px-3 py-2 text-sm hover:bg-primary-50"
                onMouseDown={() => selectPatient(p)}
              >
                {p.fullName}{" "}
                <span className="text-xs text-gray-400">({p.contactNumber})</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <label className="label-text" htmlFor="specializationFilter">
          Filter Doctors by Specialization
        </label>
        <select
          id="specializationFilter"
          className="input-field"
          value={specializationFilter}
          onChange={(e) => {
            setSpecializationFilter(e.target.value);
            setValues((v) => ({ ...v, doctor: "" }));
          }}
        >
          <option value="">All specializations</option>
          {specializations.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-text" htmlFor="doctor">
          Doctor
        </label>
        <select
          id="doctor"
          className={`input-field ${errors.doctor ? "input-error" : ""}`}
          value={values.doctor}
          onChange={(e) => setValues((v) => ({ ...v, doctor: e.target.value }))}
        >
          <option value="">Select doctor</option>
          {filteredDoctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name} — {d.specialization}
            </option>
          ))}
        </select>
        {errors.doctor && <p className="error-text">{errors.doctor}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label-text" htmlFor="date">
            Appointment Date
          </label>
          <input
            id="date"
            type="date"
            className={`input-field ${errors.date ? "input-error" : ""}`}
            value={values.date ? values.date.substring(0, 10) : ""}
            min={new Date().toISOString().substring(0, 10)}
            onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
          />
          {errors.date && <p className="error-text">{errors.date}</p>}
        </div>

        <div>
          <label className="label-text" htmlFor="time">
            Appointment Time
          </label>
          <input
            id="time"
            type="time"
            className={`input-field ${errors.time ? "input-error" : ""}`}
            value={values.time}
            onChange={(e) => setValues((v) => ({ ...v, time: e.target.value }))}
          />
          {errors.time && <p className="error-text">{errors.time}</p>}
        </div>
      </div>

      <div>
        <label className="label-text" htmlFor="status">
          Status
        </label>
        <select
          id="status"
          className="input-field"
          value={values.status}
          onChange={(e) => setValues((v) => ({ ...v, status: e.target.value as any }))}
        >
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          {isEdit && <option value="Completed">Completed</option>}
          {isEdit && <option value="Cancelled">Cancelled</option>}
        </select>
      </div>

      <div>
        <label className="label-text" htmlFor="notes">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          rows={3}
          className="input-field"
          value={values.notes}
          onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))}
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => router.push("/dashboard/appointments")}
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : isEdit ? "Update Appointment" : "Book Appointment"}
        </button>
      </div>
    </form>
  );
}

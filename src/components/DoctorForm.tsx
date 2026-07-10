"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { doctorSchema } from "@/lib/validations";
import { SPECIALIZATIONS, DAYS_OF_WEEK } from "@/lib/constants";

interface DoctorFormValues {
  name: string;
  specialization: string;
  email: string;
  availability: string[];
}

export default function DoctorForm({
  initialValues,
  doctorId,
}: {
  initialValues?: Partial<DoctorFormValues>;
  doctorId?: string;
}) {
  const router = useRouter();
  const isEdit = !!doctorId;

  const [values, setValues] = useState<DoctorFormValues>({
    name: initialValues?.name || "",
    specialization: initialValues?.specialization || "",
    email: initialValues?.email || "",
    availability: initialValues?.availability || [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function toggleDay(day: string) {
    setValues((v) => ({
      ...v,
      availability: v.availability.includes(day)
        ? v.availability.filter((d) => d !== day)
        : [...v.availability, day],
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");

    const parsed = doctorSchema.safeParse(values);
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
      const res = await fetch(isEdit ? `/api/doctors/${doctorId}` : "/api/doctors", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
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

      router.push("/dashboard/doctors");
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

      <div>
        <label className="label-text" htmlFor="name">
          Doctor Name
        </label>
        <input
          id="name"
          className={`input-field ${errors.name ? "input-error" : ""}`}
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
        />
        {errors.name && <p className="error-text">{errors.name}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label-text" htmlFor="specialization">
            Specialization
          </label>
          <select
            id="specialization"
            className={`input-field ${errors.specialization ? "input-error" : ""}`}
            value={values.specialization}
            onChange={(e) => setValues((v) => ({ ...v, specialization: e.target.value }))}
          >
            <option value="">Select specialization</option>
            {SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {errors.specialization && <p className="error-text">{errors.specialization}</p>}
        </div>

        <div>
          <label className="label-text" htmlFor="email">
            Institutional Email
          </label>
          <input
            id="email"
            type="email"
            placeholder="doctor@hospital.org"
            className={`input-field ${errors.email ? "input-error" : ""}`}
            value={values.email}
            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          />
          {errors.email && <p className="error-text">{errors.email}</p>}
          <p className="mt-1 text-xs text-gray-400">Must be unique across all doctors.</p>
        </div>
      </div>

      <div>
        <label className="label-text">Schedule Availability</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DAYS_OF_WEEK.map((day) => (
            <label key={day} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                checked={values.availability.includes(day)}
                onChange={() => toggleDay(day)}
              />
              {day}
            </label>
          ))}
        </div>
        {errors.availability && <p className="error-text">{errors.availability}</p>}
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => router.push("/dashboard/doctors")}
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : isEdit ? "Update Doctor" : "Onboard Doctor"}
        </button>
      </div>
    </form>
  );
}

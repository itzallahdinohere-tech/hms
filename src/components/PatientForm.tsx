"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { patientSchema } from "@/lib/validations";

interface PatientFormValues {
  fullName: string;
  dob: string;
  gender: string;
  contactNumber: string;
  medicalHistory: string;
}

export default function PatientForm({
  initialValues,
  patientId,
}: {
  initialValues?: Partial<PatientFormValues>;
  patientId?: string;
}) {
  const router = useRouter();
  const isEdit = !!patientId;

  const [values, setValues] = useState<PatientFormValues>({
    fullName: initialValues?.fullName || "",
    dob: initialValues?.dob || "",
    gender: initialValues?.gender || "",
    contactNumber: initialValues?.contactNumber || "",
    medicalHistory: initialValues?.medicalHistory || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof PatientFormValues>(key: K, value: PatientFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");

    const parsed = patientSchema.safeParse(values);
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
      const res = await fetch(isEdit ? `/api/patients/${patientId}` : "/api/patients", {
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

      router.push("/dashboard/patients");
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
        <label className="label-text" htmlFor="fullName">
          Full Name
        </label>
        <input
          id="fullName"
          className={`input-field ${errors.fullName ? "input-error" : ""}`}
          value={values.fullName}
          onChange={(e) => update("fullName", e.target.value)}
        />
        {errors.fullName && <p className="error-text">{errors.fullName}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label-text" htmlFor="dob">
            Date of Birth
          </label>
          <input
            id="dob"
            type="date"
            className={`input-field ${errors.dob ? "input-error" : ""}`}
            value={values.dob ? values.dob.substring(0, 10) : ""}
            onChange={(e) => update("dob", e.target.value)}
            max={new Date().toISOString().substring(0, 10)}
          />
          {errors.dob && <p className="error-text">{errors.dob}</p>}
        </div>

        <div>
          <label className="label-text" htmlFor="gender">
            Gender
          </label>
          <select
            id="gender"
            className={`input-field ${errors.gender ? "input-error" : ""}`}
            value={values.gender}
            onChange={(e) => update("gender", e.target.value)}
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          {errors.gender && <p className="error-text">{errors.gender}</p>}
        </div>
      </div>

      <div>
        <label className="label-text" htmlFor="contactNumber">
          Contact Number
        </label>
        <input
          id="contactNumber"
          placeholder="+923001234567"
          className={`input-field ${errors.contactNumber ? "input-error" : ""}`}
          value={values.contactNumber}
          onChange={(e) => update("contactNumber", e.target.value)}
        />
        {errors.contactNumber && <p className="error-text">{errors.contactNumber}</p>}
      </div>

      <div>
        <label className="label-text" htmlFor="medicalHistory">
          Medical History
        </label>
        <textarea
          id="medicalHistory"
          rows={4}
          className="input-field"
          value={values.medicalHistory}
          onChange={(e) => update("medicalHistory", e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => router.push("/dashboard/patients")}
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : isEdit ? "Update Patient" : "Register Patient"}
        </button>
      </div>
    </form>
  );
}

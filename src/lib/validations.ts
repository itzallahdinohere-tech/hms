import { z } from "zod";

export const phoneRegex = /^\+?[0-9]{7,15}$/;

export const patientSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  dob: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["male", "female", "other"], {
    errorMap: () => ({ message: "Please select a gender" }),
  }),
  contactNumber: z
    .string()
    .min(1, "Contact number is required")
    .regex(phoneRegex, "Enter a valid phone number, e.g. +923001234567"),
  medicalHistory: z.string().optional(),
});

export const doctorSchema = z.object({
  name: z.string().min(2, "Doctor name must be at least 2 characters"),
  specialization: z.string().min(1, "Please select a specialization"),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  availability: z.array(z.string()).min(1, "Select at least one available day"),
});

export const appointmentSchema = z.object({
  patient: z.string().min(1, "Please select a patient"),
  doctor: z.string().min(1, "Please select a doctor"),
  date: z.string().min(1, "Appointment date is required"),
  time: z.string().min(1, "Appointment time is required"),
  status: z.enum(["Pending", "Confirmed", "Cancelled", "Completed"]).default("Pending"),
  notes: z.string().optional(),
});

export type PatientInput = z.infer<typeof patientSchema>;
export type DoctorInput = z.infer<typeof doctorSchema>;
export type AppointmentInput = z.infer<typeof appointmentSchema>;

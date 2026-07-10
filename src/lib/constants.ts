// Shared constants safe to import from both client and server components.
// (Kept separate from the Mongoose model file so client components never
// accidentally bundle the `mongoose` package.)

export const SPECIALIZATIONS = [
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "General Medicine",
  "Gynecology",
  "ENT",
  "Psychiatry",
  "Ophthalmology",
] as const;

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

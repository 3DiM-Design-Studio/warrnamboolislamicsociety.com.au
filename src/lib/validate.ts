// One email check for the whole site. Rejects spaces, commas, semicolons, quotes and angle brackets, so
// "a@b.co,someone@else.com" cannot sneak a second recipient into an email.
const EMAIL = /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/;
export const isEmail = (v: unknown): v is string => typeof v === "string" && v.length <= 200 && EMAIL.test(v);

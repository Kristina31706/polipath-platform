import * as z from "zod";

export const PasswordRule = z
  .string()
  .min(8, { error: "Use at least 8 characters." })
  .max(200)
  .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

export const SignupSchema = z.object({
  name: z.string().trim().min(2, { error: "Please enter your name." }).max(80),
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: PasswordRule,
  terms: z.literal("on", { error: "Please agree to the terms and the privacy policy to create an account." }),
});

export const ContactSchema = z.object({
  name: z.string().trim().min(2, { error: "Please enter your name." }).max(80),
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  subject: z.string().trim().min(3, { error: "Add a short subject." }).max(150),
  body: z.string().trim().min(10, { error: "Write at least 10 characters." }).max(5000),
});

export const ApplicationSchema = z.object({
  subjects: z.string().trim().min(3, { error: "Tell us which courses or subjects you could teach." }).max(300),
  background: z.string().trim().min(20, { error: "Write at least 20 characters about your studies or experience." }).max(3000),
  motivation: z.string().trim().min(20, { error: "Write at least 20 characters about why you want to teach here." }).max(3000),
});

export const LoginSchema = z.object({
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Please enter your password." }),
});

export const ThreadSchema = z.object({
  title: z.string().trim().min(5, { error: "Give the thread a title of at least 5 characters." }).max(160),
  body: z.string().trim().min(10, { error: "Write at least 10 characters." }).max(20000),
});

export const PostSchema = z.object({
  body: z.string().trim().min(2, { error: "Write a reply first." }).max(20000),
});

export type FormState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      /** What the person typed, sent back so the form is not emptied when there is a mistake. */
      values?: Record<string, string>;
    }
  | undefined;

/** Turns zod issues into { field: [messages] } for forms. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** The text fields of a form, to give back when it has a mistake. Never include passwords. */
export function keepValues(formData: FormData, names: string[]) {
  const out: Record<string, string> = {};
  for (const name of names) out[name] = String(formData.get(name) ?? "");
  return out;
}

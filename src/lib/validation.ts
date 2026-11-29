import * as z from "zod";

export const SignupSchema = z.object({
  name: z.string().trim().min(2, { error: "Please enter your name." }).max(80),
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: z
    .string()
    .min(8, { error: "Use at least 8 characters." })
    .max(200)
    .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
    .regex(/[0-9]/, { error: "Include at least one number." }),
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
  | { errors?: Record<string, string[] | undefined>; message?: string }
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

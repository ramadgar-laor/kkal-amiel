"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// KKL / Amiel user management for Amiel staff (and admins) -- /amiel/users.
// The real rules live in the database functions staff_create_user /
// staff_update_user / staff_delete_user (migration
// stage_t_amiel_manage_staff_users): only kkal/amiel users can be created,
// edited or deleted, never admins or ambassadors, never your own role, never
// yourself. These actions just validate input and translate errors.

const MANAGED_ROLES = ["kkal", "amiel"] as const;

const createSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(MANAGED_ROLES),
  displayName: z.string().trim().min(1),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
});
export type StaffCreateInput = z.infer<typeof createSchema>;

const updateSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().trim().min(1),
  phone: z.string().trim().max(40),
  role: z.enum(MANAGED_ROLES),
});
export type StaffUpdateInput = z.infer<typeof updateSchema>;

type Result = { success: true } | { error: string };

const ERRORS: Record<string, string> = {
  email_exists: "כבר קיים משתמש עם כתובת המייל הזו",
  invalid_email: "כתובת המייל אינה תקינה",
  password_too_short: "הסיסמה חייבת להכיל לפחות 8 תווים",
  role_not_allowed: "אפשר לבחור רק קק\"ל או עמיאל",
  target_not_allowed: "אין הרשאה לשנות את המשתמש הזה",
  cannot_change_own_role: "אי אפשר לשנות את ההרשאה של עצמך",
  cannot_delete_self: "אי אפשר למחוק את המשתמש של עצמך",
  name_required: "יש להזין שם",
  not_allowed: "אין הרשאה לפעולה הזו",
};

function friendly(message: string | undefined): string {
  if (!message) return "הפעולה נכשלה, נסו שוב";
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return key ? ERRORS[key] : "הפעולה נכשלה, נסו שוב";
}

export async function staffCreateUser(input: StaffCreateInput): Promise<Result> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: "יש למלא את כל השדות כנדרש" };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_create_user", {
    p_email: v.email,
    p_password: v.password,
    p_role: v.role,
    p_display_name: v.displayName,
    p_phone: v.phone || null,
  });
  if (error) return { error: friendly(error.message) };
  return { success: true };
}

export async function staffUpdateUser(input: StaffUpdateInput): Promise<Result> {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { error: "יש להזין שם" };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_update_user", {
    p_id: v.id,
    p_display_name: v.displayName,
    p_phone: v.phone,
    p_role: v.role,
  });
  if (error) return { error: friendly(error.message) };
  return { success: true };
}

export async function staffDeleteUser(id: string): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return { error: "שגיאה" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("staff_delete_user", { p_id: id });
  if (error) return { error: friendly(error.message) };
  return { success: true };
}

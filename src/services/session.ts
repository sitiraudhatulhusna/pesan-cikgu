export type Role = "parent" | "teacher" | "admin";

export interface SessionChild {
  id: string;
  name: string;
  className: string;
}

/** Minimal session view used by the UI. The source of truth is the
 * Supabase session + profiles row; AuthProvider reads profiles.role. */
export interface Session {
  userId: string;
  name: string;
  email: string;
  role: Role;
  /** Teacher sign-up choice; false for parents/admin. */
  teacher?: { isClassTeacher: boolean };
}

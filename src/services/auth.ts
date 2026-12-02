"use client";

import { DEMO_OTP } from "@/mock/data";

export type Role = "parent" | "teacher" | "admin";

export interface SessionChild {
  id: string;
  name: string;
  className: string;
}

export interface Session {
  userId: string;
  name: string;
  email: string;
  role: Role;
  schoolId: string;
  children?: SessionChild[];
  teacher?: { type: "class" | "subject" | "cca"; classes: string[] };
}

export interface ParentSignup {
  role: "parent";
  name: string;
  email: string;
  phone: string;
  children: SessionChild[];
}

export interface TeacherSignup {
  role: "teacher";
  name: string;
  email: string;
  schoolCode: string;
  teacherType: "class" | "subject" | "cca";
  classes: string[];
}

export type SignupData = ParentSignup | TeacherSignup;

export interface AuthError extends Error {
  code:
    | "duplicate-email"
    | "account-not-found"
    | "wrong-code"
    | "expired-code"
    | "max-attempts";
}

const USERS_KEY = "pc-users";
const SESSION_KEY = "pc-session";
const OTP_KEY = "pc-otp";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const authError = (code: AuthError["code"], message: string): AuthError =>
  Object.assign(new Error(message), { code }) as AuthError;

interface StoredUser extends Session {
  phone?: string;
}

interface StoredOtp {
  email: string;
  purpose: "signup" | "login";
  code: string;
  expiresAt: number;
  attempts: number;
}

function readUsers(): StoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]") as StoredUser[];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readOtp(): StoredOtp | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(OTP_KEY) ?? "null") as StoredOtp | null;
  } catch {
    return null;
  }
}

/** Seed demo accounts once so the demo login shortcuts always work. */
function seedDemoUsers() {
  const users = readUsers();
  if (!users.some((u) => u.email === "aminah.yusof@gmail.com")) {
    users.push({
      userId: "demo-parent-1",
      name: "Aminah binti Yusof",
      email: "aminah.yusof@gmail.com",
      role: "parent",
      schoolId: "SKTC2026",
      phone: "012-345 6789",
      children: [
        { id: "child-abu", name: "Abu Bakar", className: "1 Arif" },
        { id: "child-siti", name: "Siti Aisyah", className: "4 Bestari" },
      ],
    });
  }
  if (!users.some((u) => u.email === "nurul.huda@moe-dl.edu.my")) {
    users.push({
      userId: "demo-teacher-1",
      name: "Nurul Huda binti Hassan",
      email: "nurul.huda@moe-dl.edu.my",
      role: "teacher",
      schoolId: "SKTC2026",
      teacher: { type: "class", classes: ["1 Arif"] },
    });
  }
  writeUsers(users);
}

export const auth = {
  /** Sends a 6-digit OTP. Logs it and exposes it via onDevOtp in dev mode. */
  async sendOtp(
    email: string,
    purpose: "signup" | "login",
    onDevOtp?: (code: string) => void,
  ): Promise<{ expiresAt: number }> {
    await delay(600);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const otp: StoredOtp = { email, purpose, code, expiresAt, attempts: 0 };
    localStorage.setItem(OTP_KEY, JSON.stringify(otp));
    // The demo code always works alongside the generated one.
    localStorage.setItem(
      OTP_KEY + "-demo",
      JSON.stringify({ ...otp, code: DEMO_OTP }),
    );
    console.log(`[Pesan Cikgu] OTP untuk ${email}: ${code}`);
    if (onDevOtp) onDevOtp(code);
    return { expiresAt };
  },

  async verifyOtp(email: string, code: string): Promise<boolean> {
    await delay(400);
    const stored = readOtp();
    if (!stored || stored.email !== email) {
      throw authError("wrong-code", "no otp");
    }
    if (stored.expiresAt < Date.now()) {
      throw authError("expired-code", "expired");
    }
    if (stored.attempts >= 5) {
      throw authError("max-attempts", "max attempts");
    }
    if (code !== stored.code && code !== DEMO_OTP) {
      stored.attempts += 1;
      localStorage.setItem(OTP_KEY, JSON.stringify(stored));
      throw authError("wrong-code", "wrong code");
    }
    localStorage.removeItem(OTP_KEY);
    localStorage.removeItem(OTP_KEY + "-demo");
    return true;
  },

  async register(data: SignupData): Promise<Session> {
    await delay(600);
    seedDemoUsers();
    const users = readUsers();
    if (
      users.some((u) => u.email === data.email && u.role === data.role)
    ) {
      throw authError("duplicate-email", "already registered");
    }
    const session: Session = {
      userId: `user-${Date.now()}`,
      name: data.name,
      email: data.email,
      role: data.role,
      schoolId: "SKTC2026",
      ...(data.role === "parent"
        ? { children: data.children }
        : {
            teacher: {
              type: (data as TeacherSignup).teacherType,
              classes: (data as TeacherSignup).classes,
            },
          }),
    };
    users.push(session as StoredUser);
    writeUsers(users);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },

  async login(email: string, role: Role): Promise<Session> {
    await delay(600);
    seedDemoUsers();
    const user = readUsers().find(
      (u) => u.email === email && u.role === role,
    );
    if (!user) {
      throw authError("account-not-found", "not found");
    }
    const { phone: _phone, ...session } = user;
    void _phone;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },

  getSession(): Session | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
  },
};

export type AuthService = typeof auth;

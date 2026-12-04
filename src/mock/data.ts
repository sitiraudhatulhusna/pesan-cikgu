export interface MockChild {
  id: string;
  name: string;
  className: string;
}

export const MOCK_SCHOOL = {
  name: "SK Taman Ceria",
  city: "Kuala Lumpur",
  code: "SKTC2026",
};

export const CHILD_LINK_CODES: Record<string, MockChild> = {
  "SKTC-1A-024": { id: "child-abu", name: "Abu Bakar", className: "1 Arif" },
  "SKTC-4B-011": {
    id: "child-siti",
    name: "Siti Aisyah",
    className: "4 Bestari",
  },
};

export const TEACHER_ROLES = ["Guru kelas", "Guru subjek", "Guru penasihat CCA"];
export const TEACHER_CLASSES = ["1 Arif", "1 Bestari", "2 Arif", "4 Bestari"];

export const DEMO_PARENT = {
  name: "Aminah binti Yusof",
  phone: "012-345 6789",
  email: "aminah.yusof@gmail.com",
  children: [CHILD_LINK_CODES["SKTC-1A-024"], CHILD_LINK_CODES["SKTC-4B-011"]],
};

export const DEMO_TEACHER = {
  name: "Nurul Huda binti Hassan",
  email: "nurul.huda@moe-dl.edu.my",
  role: "Guru kelas",
  classes: ["1 Arif"],
};

export const DEMO_OTP = "482915";

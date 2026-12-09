import "server-only";
import data from "@/data/faculty.json";

// FAST faculty as listed on each campus's own website (see scripts/faculty.py).
// Only official university addresses are shown.

export type CampusCode = "isb" | "lhr" | "khi" | "pwr" | "cfd" | "mtn";

export type FacultyMember = {
  n: string; // name
  r: string; // designation as the campus writes it
  k: string; // rank group
  d: string; // department
  c: CampusCode;
  e: string | null; // official email
  x: string | null; // extension
  p: string | null; // official profile
  s: 0 | 1; // HEC approved PhD supervisor
  h: 0 | 1; // heads a department, school or campus
  l: 0 | 1; // on leave
};

export type CampusInfo = {
  name: string;
  site: string;
  phone: string | null;
  source: string;
  email?: string;
};

type Raw = { read: string; campuses: Record<CampusCode, CampusInfo & { profile: string }>; people: FacultyMember[] };
const raw = data as unknown as Raw;

export const FACULTY_READ_ON = raw.read;

export const CAMPUS_INFO: Record<CampusCode, CampusInfo> = Object.fromEntries(
  Object.entries(raw.campuses).map(([code, c]) => [
    code,
    { name: c.name, site: c.site, phone: c.phone, source: c.source, ...(c.email ? { email: c.email } : {}) },
  ]),
) as Record<CampusCode, CampusInfo>;

export function listFaculty(): FacultyMember[] {
  return raw.people;
}

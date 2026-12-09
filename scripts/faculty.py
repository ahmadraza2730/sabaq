"""Builds src/data/faculty.json from the files in scripts/faculty-data/.

Each file is copied from a FAST campus website's faculty pages (see the
header of each file). This script only cleans it up: it fixes obvious typos in
official addresses, drops personal (non-university) addresses and student-ID
addresses, and works out rank, on-leave and head-of-department flags.

Run from the repo root:  python3 scripts/faculty.py
"""

import json
import os
import re

CAMPUSES = {
    "isb": {"name": "Islamabad", "site": "https://isb.nu.edu.pk", "phone": "(051) 111-128-128",
            "profile": "https://isb.nu.edu.pk/NEW/Profile.php?id={}",
            "source": "https://isb.nu.edu.pk/NEW/Academics/Faculty-DCS.php"},
    "lhr": {"name": "Lahore", "site": "https://lhr.nu.edu.pk", "phone": "(042) 111-128-128",
            "profile": "https://lhr.nu.edu.pk/{}", "source": "https://lhr.nu.edu.pk/faculty/"},
    "khi": {"name": "Karachi", "site": "https://khi.nu.edu.pk", "phone": None,
            "profile": "https://khi.nu.edu.pk/personnel/{}/", "source": "https://khi.nu.edu.pk/faculty-php/"},
    "pwr": {"name": "Peshawar", "site": "https://pwr.nu.edu.pk", "phone": "(091) 111-128-128",
            "profile": "https://pwr.nu.edu.pk/faculty-profile.php?id={}", "source": "https://pwr.nu.edu.pk/cs-faculty/"},
    "cfd": {"name": "Chiniot-Faisalabad", "site": "https://cfd.nu.edu.pk", "phone": None,
            "profile": "https://cfd.nu.edu.pk/faculty/{}/", "source": "https://cfd.nu.edu.pk/all-departments/"},
    "mtn": {"name": "Multan", "site": "https://mtn.nu.edu.pk", "phone": "(061) 111-128-128",
            "profile": "https://mtn.nu.edu.pk{}", "source": "https://mtn.nu.edu.pk/departments/computer-science",
            "email": "info.mtn@nu.edu.pk"},
}

DEPARTMENTS = {
    "FAST School of Computing": "Computing (CS, SE, AI, Cyber Security)",
    "Department of Science & Humanities": "Sciences and Humanities",
    "FAST School of Management": "Management Sciences",
    "Computing": "Computing (CS, SE, AI)",
}

TYPOS = [
    (r"@nuedu\.pk$", "@nu.edu.pk"),
    (r"@isn\.nu\.edu\.pk$", "@isb.nu.edu.pk"),
    (r"@nu\.edu\.pkk$", "@nu.edu.pk"),
    (r"@nu\.du\.pk$", "@nu.edu.pk"),
]

RANKS = [
    ("Associate Professor", r"associate prof"),
    ("Assistant Professor", r"assistant prof"),
    ("Professor", r"\bprof"),
    ("Senior Lecturer", r"senior lecturer"),
    ("Lecturer", r"lecturer"),
    ("Instructor", r"instructor"),
    ("Lab Engineer", r"lab engineer"),
    ("Adjunct", r"adj"),
]


def clean_email(raw):
    e = raw.replace(" ", "").strip().lower()
    if not e or e == "-":
        return None
    for pattern, fix in TYPOS:
        e = re.sub(pattern, fix, e)
    if not re.fullmatch(r"[a-z0-9._+-]+@([a-z]+\.)?nu\.edu\.pk", e):
        return None  # personal or unrecognised address: students use the official profile instead
    if re.match(r"^[a-z]\d{6}@", e):
        return None  # student-ID address
    return e


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    people, dropped = [], []
    for code, campus in CAMPUSES.items():
        dept = None
        for line in open(os.path.join(root, "scripts/faculty-data", f"{code}.txt"), encoding="utf-8"):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("# "):
                continue
            if line.startswith("## "):
                dept = DEPARTMENTS.get(line[3:], line[3:])
                continue
            name, role, email, sup, ext, key = line.split("|")
            leave = bool(re.search(r"on\s*leave", name + role, re.I))
            name = re.sub(r"\s*\((on leave)\)\s*", " ", name, flags=re.I)
            name = re.sub(r",?\s*PhD\b", "", name).replace(" ,", ",").strip(" ,")
            name = re.sub(r"\s+", " ", name.replace("Ms.Sabeen", "Ms. Sabeen"))
            role = re.sub(r"\s*\(?on\s*leave\)?\s*", " ", role, flags=re.I)
            role = re.sub(r"\s*,\s*", ", ", role).replace("professor", "Professor").strip(" ,")
            role = re.sub(r"\s+", " ", role)
            rank = next((r for r, p in RANKS if re.search(p, role, re.I)), "Other")
            head = bool(re.search(r"\bho[ds]\b|head|dean|director|in-?charge", role, re.I))
            clean = clean_email(email)
            if email.strip() and email.strip() != "-" and not clean:
                dropped.append(f"{campus['name']}: {name} <{email}>")
            people.append({
                "n": name,
                "r": role,
                "k": rank,
                "d": dept,
                "c": code,
                "e": clean,
                "x": ext or None,
                "p": campus["profile"].format(key) if key else None,
                "s": 1 if sup == "1" else 0,
                "h": 1 if head else 0,
                "l": 1 if leave else 0,
            })
    out = {
        "read": "2026-12-10",
        "campuses": CAMPUSES,
        "people": people,
    }
    with open(os.path.join(root, "src/data/faculty.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(len(people), "faculty;", sum(1 for p in people if p["e"]), "with an official email")
    for d in dropped:
        print("  no email shown:", d)


if __name__ == "__main__":
    main()

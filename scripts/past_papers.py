"""Builds src/data/pastPapers.json: an index of FAST past papers held in
public student-run GitHub repositories.

Sabaq does not copy any paper. For each repository it reads the file list
(git partial clone, no file contents), keeps exam papers and quizzes, matches
the course folder to a Sabaq course, and drops files whose content hash was
already seen in an earlier repository. The site links each paper to GitHub.

Run from the repo root:  python3 scripts/past_papers.py
"""

import json
import os
import re
import subprocess
import sys
import tempfile

# (repo, campus or None, how to find the course folder, which files to keep)
#   course: "depth:N" -> path part N is the course folder; "fixed:KEY" -> every file is that course
#   keep:   "all" -> every document; "exams" -> only files in exam folders or with exam names
SOURCES = [
    ("nuces-isb-past-papers/fsc-past-papers", "Islamabad", "isb", "all"),
    ("codewith-usama/PastPaper-FAST-NUCES", None, "depth:0", "exams_or_named"),
    ("abdulsaboor190/FAST_Past_Papers", "Karachi", "depth:0", "all"),
    ("owaissultan3000/NUCES-PAST-PAPERS", "Karachi", "depth:0", "all"),
    ("Vipalraj28/fast-past-papers", None, "vipal", "all"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-1", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-2", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-3", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-4", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-5", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-6", "Karachi", "depth:0", "exams"),
    ("FAST-NUCES-Hub/FAST-KHI-Semester-7", "Karachi", "depth:0", "exams"),
    ("Rida-Zubair/Fast-University-Past-Papers", None, "depth:1", "all"),
    ("MohammadIbraheem71/fast_nuces_past_papers", None, "depth:0", "all"),
    ("ibadsaleem/FAST-Nuces_Past-Papers", None, "depth:0", "all"),
    ("ShahryarTech0/Past-Papers-of-Fast-uni", None, "fixed:ai", "all"),
    ("VrLegion/Pf-ProgrammingFundamentals-Past-Papers-Of-Fast-University", None, "fixed:pf", "vrlegion"),
    ("Girdharilal-aiml/PF_LAB_PAST_PAPERS_FAST_NUCES_2025", None, "fixed:pf", "all"),
    ("Baziluddin/3rd-Semester-", None, "depth:0", "exams"),
    ("asheeradnan/FAST-NUCES-CFD-Campus", "Chiniot-Faisalabad", "depth:0", "exams"),
    ("AfsarRasool/Fast-University-Material", "Karachi", "depth:1", "exams"),
    ("sdnr1418/FAST-DataScience-Insights", "Lahore", "depth:1", "exams"),
]

DOC = re.compile(r"\.(pdf|docx?|pptx?|png|jpe?g)$", re.I)
EXAM_DIR = re.compile(r"past ?papers?|pastpaper|lab finals|quiz|sessional|\bmids?\b|\bfinals?\b|exam", re.I)
EXAM_NAME = re.compile(r"\b(mid|midterm|mid-?term|final|finals|sessional|sessionals|quiz|exam|paper|mt[12])\b|mid ?[12]|sess", re.I)
NOT_PAPER_DIR = re.compile(
    r"slides|lecture|notes|books?\b|lab tasks|lab manual|practi[cs]e|project|assignments?|homework|"
    r"formulas|solutions? manual|chapter|resources|class practise|case studies|codes?\b|dry runs|bitwise|"
    r"task activities|essays|outline",
    re.I,
)

# Canonical courses: key -> (display name, Sabaq code or None)
COURSES = {
    "pf": ("Programming Fundamentals", "CS1002"),
    "ict": ("Introduction to ICT", "CL1000"),
    "calculus": ("Calculus and Analytical Geometry", "MT1003"),
    "physics": ("Applied Physics", "NS1001"),
    "english": ("Functional English", "SS1012"),
    "islamic": ("Islamic Studies", "SS1007"),
    "pakstudies": ("Pakistan Studies", "SS1015"),
    "ideology": ("Ideology and Constitution of Pakistan", "SS1013"),
    "oop": ("Object Oriented Programming", "CS1004"),
    "dld": ("Digital Logic Design", "EE1005"),
    "expo": ("Expository Writing", "SS1014"),
    "mvc": ("Multivariable Calculus", "MT1008"),
    "discrete": ("Discrete Structures", "CS1005"),
    "ds": ("Data Structures", "CS2001"),
    "coal": ("Computer Organization and Assembly Language", "EE2003"),
    "la": ("Linear Algebra", "MT1004"),
    "prob": ("Probability and Statistics", "MT2005"),
    "db": ("Database Systems", "CS2005"),
    "os": ("Operating Systems", "CS2006"),
    "algo": ("Design and Analysis of Algorithms", "CS2009"),
    "cn": ("Computer Networks", "CS3001"),
    "infosec": ("Information Security", "CS3002"),
    "sda": ("Software Design and Analysis", "CS3004"),
    "toa": ("Theory of Automata", "CS3005"),
    "se": ("Software Engineering", "CS3009"),
    "fse": ("Fundamentals of Software Engineering", "CS2004"),
    "cloud": ("Cloud Computing", "CS4075"),
    "ai": ("Artificial Intelligence", "AI2002"),
    "pai": ("Programming for AI", "AI2001"),
    "krr": ("Knowledge Representation and Reasoning", "AI3001"),
    "cv": ("Computer Vision", "AI4002"),
    "civics": ("Civics and Community Engagement", "SS2043"),
    "spm": ("Fundamentals of Software Project Management", "SE4092"),
    "datamining": ("Data Mining", "DS3005"),
    "ids": ("Introduction to Data Science", "DS2005"),
    "dav": ("Data Analysis and Visualization", "DS3001"),
    "dwbi": ("Data Warehousing and Business Intelligence", "DS3004"),
    "entre": ("Entrepreneurship", "MG4011"),
    # Courses Sabaq has no page for yet: listed on /past-papers only.
    "ca": ("Computer Architecture", None),
    "cc": ("Compiler Construction", None),
    "tbw": ("Technical and Business Writing", None),
    "ir": ("Information Retrieval", None),
    "pdc": ("Parallel and Distributed Computing", None),
    "numerical": ("Numerical Computing", None),
    "hci": ("Human Computer Interaction", None),
    "graph": ("Graph Theory", None),
    "de": ("Differential Equations", None),
    "dlp": ("Deep Learning for Perception", None),
    "ppit": ("Professional Practices in IT", None),
    "fom": ("Fundamentals of Management", None),
    "accounting": ("Fundamentals of Accounting", None),
    "economics": ("Principles of Economics", None),
    "psychology": ("Psychology", None),
    "sociology": ("Sociology", None),
    "devops": ("DevOps", None),
    "recsys": ("Recommender Systems", None),
    "dip": ("Digital Image Processing", None),
    "netsec": ("Network Security", None),
    "stats": ("Advanced Statistics", None),
    "bigdata": ("Fundamentals of Big Data Analytics", None),
    "comm": ("Communication and Presentation Skills", None),
}

# Normalised folder name -> course key. Checked in order; first match wins.
ALIASES = [
    (r"^(pf|programming fundamentals?|programming lab|intro(duction)? to programming)$", "pf"),
    (r"^(ict|iict|intro\.? to info and comm\.? technologies|introduction to ict)$", "ict"),
    (r"^(cal|calculus)$", "calculus"),
    (r"^(ap|applied physics)$", "physics"),
    (r"^(functional english|english composition and compression)$", "english"),
    (r"^islamic studies$", "islamic"),
    (r"^pakistan studies$", "pakstudies"),
    (r"^ideology (&|and) constitution of pakistan$", "ideology"),
    (r"^(oop|object oriented (programming|programmng|porgamming)|objected oriented programming)$", "oop"),
    (r"^(dld|digital logic (& )?(and )?design)$", "dld"),
    (r"^(ew|expo writing|expository writing)$", "expo"),
    (r"^(mvc|multi ?variable calculus)$", "mvc"),
    (r"^(dss|discrete|discrete structures)$", "discrete"),
    (r"^(ds|dsa|data structures)$", "ds"),
    (r"^(coal|computer organization (&|and) assembly language)$", "coal"),
    (r"^(la|linear algebra)$", "la"),
    (r"^(prob|probability (&|and) statistics)$", "prob"),
    (r"^(db|database|database systems?)$", "db"),
    (r"^(os|operating systems?)$", "os"),
    (r"^(algo|algorithms|alanysis of algorithms|analysis of algorithms|design (&|and) analysis of algorithms)$", "algo"),
    (r"^(cn|computer networks)$", "cn"),
    (r"^information security$", "infosec"),
    (r"^(sda|software design (&|and) analysis|system design (&|and) analysis|ooad)$", "sda"),
    (r"^(toa|theory of automata)$", "toa"),
    (r"^(se|software engineering)$", "se"),
    (r"^fundamentals of software engineering$", "fse"),
    (r"^(cloud|cloud computing)$", "cloud"),
    (r"^(ai|artificial intelligence)$", "ai"),
    (r"^(data sci|data science)$", "ids"),
    (r"^introduction to data science$", "ids"),
    (r"^data analysis and visualization$", "dav"),
    (r"^data warehousing and bi$", "dwbi"),
    (r"^(civics (&|and) community engagement)$", "civics"),
    (r"^fundamentals of software project management$", "spm"),
    (r"^(ca|computer architecture)$", "ca"),
    (r"^(cc|compiler construction)$", "cc"),
    (r"^(deep learning for perceptron)$", "dlp"),
    (r"^digital image processing$", "dip"),
    (r"^(pdc)$", "pdc"),
    (r"^(tbw|technical (&|and) business writing)$", "tbw"),
    (r"^(ir|information retrieval)$", "ir"),
    (r"^(pdc|parallel (&|and) distributed computing)$", "pdc"),
    (r"^numerical computing$", "numerical"),
    (r"^(ahci|human computer interaction|applied human computer interaction)$", "hci"),
    (r"^graph( theory)?$", "graph"),
    (r"^differential equations$", "de"),
    (r"^(dlp|deep learning (with|for) perception)$", "dlp"),
    (r"^(ppit|professional practices in it)$", "ppit"),
    (r"^(fom|fundamentals of management)$", "fom"),
    (r"^fundamentals of accounting$", "accounting"),
    (r"^principles of economics$", "economics"),
    (r"^psychology$", "psychology"),
    (r"^sociology$", "sociology"),
    (r"^dev ops$", "devops"),
    (r"^recommended systems$", "recsys"),
    (r"^dip$", "dip"),
    (r"^ncys$", "netsec"),
    (r"^advanced statistics$", "stats"),
    (r"^fundamental of big data analytics$", "bigdata"),
    (r"^communication and presentation skills$", "comm"),
]

# Folder names in the Islamabad archive (kept from the old hand-made map).
ISB_FOLDERS = {
    "applied physics (ap)": "physics", "applied physics": "physics", "calculus": "calculus",
    "functional english": "english", "pf": "pf", "pf-lab": "pf", "programming fundamentals": "pf",
    "programming fundamentals lab": "pf", "pakistan studies": "pakstudies",
    "civics and community service": "civics", "digital logic design (dld)": "dld",
    "digital logic design": "dld", "digital logic design lab": "dld", "dld-lab": "dld",
    "expository writing": "expo", "islamic studies": "islamic", "multi variable calculus": "mvc",
    "oop": "oop", "oop-lab": "oop", "object oriented programming": "oop",
    "object oriented programming lab": "oop", "coal": "coal", "coal-lab": "coal", "coal lab": "coal",
    "data structures": "ds", "data structures lab": "ds", "discrete structures": "discrete",
    "linear algebra": "la", "programming for ai": "pai", "programming for ai lab": "pai",
    "database systems (db)": "db", "database systems-lab (db-lab)": "db", "database": "db",
    "database lab": "db", "operating systems (os)": "os", "operating systems": "os",
    "operating systems lab": "os", "os-lab": "os", "probability and statistics": "prob",
    "computer networks (cnet)": "cn", "computer networks lab": "cn", "computer networks": "cn",
    "design & analysis of algorithms (algo)": "algo", "design analysis of algorithms": "algo",
    "knowledge representation and reasoning (krr)": "krr", "sda": "sda",
    "software design analysis (sda)": "sda", "theory of automata": "toa", "ai lab": "ai",
    "artificial intelligence (ai)": "ai", "artificial intelligence": "ai",
    "artificial intelligence lab": "ai", "software engineering (se)": "se",
    "software engineering": "se", "cloud computing": "cloud", "computer vision": "cv",
    "information security (info sec)": "infosec", "fundamentals of spm": "spm", "data mining": "datamining",
}


def normalise(folder):
    f = folder.lower()
    f = re.sub(r"^[a-z]{2}\d{4}\s*-\s*", "", f)  # "CS1002-Programming Fundamentals"
    f = re.sub(r"\((lab|theory)\)", " ", f)
    f = re.sub(r"\(([a-z]+)\)$", " ", f)  # "(COAL)", "(DLD)"
    f = re.sub(r"[_]", " ", f)
    f = re.sub(r"-(lab|theory)\b", " ", f)
    f = re.sub(r"\b(pp|past paper and quizzes)\b", " ", f)
    f = re.sub(r"\s+(lab|theory)\s*$", " ", f)
    return re.sub(r"\s+", " ", f).strip(" -")


def course_key(folder):
    n = normalise(folder)
    for pattern, key in ALIASES:
        if re.match(pattern, n):
            return key
    return None


def kind_of(name, context):
    texts = [re.sub(r"[_+]", " ", t.lower()) for t in (name, context)]
    two = r"sess+(?:ional)?[\s#-]*0?(ii|2)(?![a-z0-9])|mid[\s-]*(term)?[\s-]*0?(2|ii)(?![a-z0-9])|\bmt2\b|second sessional"
    one = r"sess+(?:ional)?[\s#-]*0?(i|1)(?![a-z0-9])|mid[\s-]*(term)?[\s-]*0?(1|i)(?![a-z0-9])|\bmt1\b|first sessional"
    for t in texts:
        if re.search(two, t):
            return "Sessional II"
        if re.search(one, t):
            return "Sessional I"
    for t in texts:
        if re.search(r"final", t):
            return "Final"
        if re.search(r"sess+ional", t):
            return "Sessional I"
        if re.search(r"\bmid|midterm", t):
            return "Mid"
        if re.search(r"quiz", t):
            return "Quiz"
    return "Other"


def term_of(name):
    m = re.search(r"(fall|spring|sp[r]?ing|sring|summer)[\s_+-]*'?(\d{4}|\d{2})\b", name, re.I)
    if m:
        y = int(m.group(2))
        y = 2000 + y if y < 100 else y
        s = m.group(1).lower()
        season = "Fall" if s.startswith("f") else "Summer" if s.startswith("su") else "Spring"
        return f"{season} {y}", y
    m = re.search(r"\b(\d{4})[\s_+-]*(fall|spring|summer)\b", name, re.I)
    if m:
        return f"{m.group(2).capitalize()} {m.group(1)}", int(m.group(1))
    m = re.search(r"(?:^|[\s_(-])(F|FA|SP|S|SU)[\s-]?(\d{4}|\d{2})(?=$|[\s_)-])", name, re.I)
    if m:
        y = int(m.group(2))
        y = 2000 + y if y < 100 else y
        c = m.group(1).upper()
        season = "Fall" if c.startswith("F") else "Summer" if c == "SU" else "Spring"
        return f"{season} {y}", y
    m = re.search(r"\b(\d{2})([FSU])\b", name)
    if m:
        y = 2000 + int(m.group(1))
        return f"{ {'F': 'Fall', 'S': 'Spring', 'U': 'Summer'}[m.group(2)]} {y}", y
    m = re.search(r"(?<![A-Za-z\d])(20[012]\d)(?!\d)", name)
    if m:
        return m.group(1), int(m.group(1))
    return None, None


def list_repo(repo):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            ["git", "clone", "-q", "--filter=blob:none", "--no-checkout", "--depth", "1",
             f"https://github.com/{repo}.git", tmp],
            check=True, timeout=180,
        )
        branch = subprocess.run(["git", "-C", tmp, "rev-parse", "--abbrev-ref", "HEAD"],
                                capture_output=True, text=True, check=True).stdout.strip()
        out = subprocess.run(["git", "-C", tmp, "ls-tree", "-r", "HEAD"],
                             capture_output=True, text=True, check=True).stdout
    files = []
    for line in out.splitlines():
        meta, path = line.split("\t", 1)
        _, kind, sha = meta.split()
        if kind == "blob":
            files.append((path, sha))
    return branch, files


def classify(source, path):
    repo, campus, course_rule, keep = source
    parts = path.split("/")
    file = parts[-1]
    if not DOC.search(file) or re.match(r"(readme|put_papers_here|logo)", file, re.I):
        return None
    dirs = parts[:-1]

    if course_rule == "isb":
        outline = parts[0] == "Course Outlines"
        if not outline and not re.match(r"semester-\d", parts[0], re.I):
            return None
        folder = parts[2] if outline else (parts[1] if len(parts) > 2 else None)
        if not folder:
            return None
        key = ISB_FOLDERS.get(folder.lower()) or course_key(folder)
        kind = "Course outline" if outline else None
        lab = bool(re.search(r"\blab\b|-lab", folder, re.I) or re.search(r"\blab\b", file, re.I))
        return folder, key, kind, lab
    if course_rule == "vipal":
        if parts[:3] != ["vipal-papers", "vipal-papers", "papers"] or len(parts) < 5:
            return None
        folder = parts[3]
        if folder == "Unsorted":
            return None
        folder_n = {"Cal": "Calculus", "DSA Lab": "Data Structures Lab", "Programming Lab": "PF Lab",
                    "COAL Lab": "COAL Lab"}.get(folder, folder)
        key = course_key(re.sub(r"\s*lab$", "", folder_n, flags=re.I))
        lab = "lab" in folder.lower() or bool(re.search(r"\blab\b", file, re.I))
        return folder_n, key, None, lab
    if course_rule.startswith("fixed:"):
        key = course_rule.split(":")[1]
        if keep == "vrlegion":
            top = parts[0] if len(parts) > 1 else ""
            if not re.search(r"past papers|pf lab|quizes|sessionals", path, re.I):
                return None
            if re.search(r"dry runs|practice|assignments|project|bitwise - if", top, re.I):
                return None
        lab = bool(re.search(r"\blab\b", path, re.I)) or repo.startswith("Girdharilal")
        return COURSES[key][0], key, None, lab

    depth = int(course_rule.split(":")[1])
    if len(dirs) <= depth:
        # File sits above any course folder: only keep it when its name says which course.
        return None
    folder = dirs[depth]
    below = dirs[depth + 1:]
    if keep in ("exams", "exams_or_named"):
        in_exam_dir = any(EXAM_DIR.search(d) for d in below)
        in_other_dir = any(NOT_PAPER_DIR.search(d) for d in below)
        named = bool(EXAM_NAME.search(file))
        if keep == "exams" and not (in_exam_dir or (named and not in_other_dir)):
            return None
        if keep == "exams_or_named" and in_other_dir:
            return None
        if re.search(r"assignment|homework|lab ?task|lecture|slides?\b|notes\b|week ?\d", file, re.I) and not named:
            return None
    if keep == "all" and any(NOT_PAPER_DIR.search(d) for d in below):
        return None
    if re.search(r"assignment|homework|lab ?task|lecture|notes\b|slides?\b|week ?\d|syllabus", file, re.I) \
            and not re.search(r"\b(mid|final|sessional|exam|quiz)", file, re.I):
        return None
    lab = bool(re.search(r"\blab\b", folder, re.I) or any(re.search(r"\blab\b", d, re.I) for d in below)
               or re.search(r"\blab\b", file, re.I))
    clean = re.sub(r"_pp$|_PP$| PP$", "", folder)
    if folder == "Finals2020":
        for pattern, key in [(r"^AI", "ai"), (r"^CN", "cn"), (r"IR", "ir"), (r"TBW", "tbw"),
                             (r"^SE", "se"), (r"Automata", "toa")]:
            if re.search(pattern, file):
                return COURSES[key][0], key, None, lab
        return None
    return clean, course_key(folder), None, lab


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    seen = set()
    sources_out, papers, unmapped = [], [], {}
    for index, source in enumerate(SOURCES):
        repo, campus = source[0], source[1]
        try:
            branch, files = list_repo(repo)
        except Exception as error:  # noqa: BLE001
            print(f"skip {repo}: {error}", file=sys.stderr)
            continue
        sources_out.append({"repo": repo, "branch": branch, "campus": campus})
        src = len(sources_out) - 1
        kept = 0
        for path, sha in sorted(files):
            info = classify(source, path)
            if not info:
                continue
            folder, key, kind, lab = info
            if sha in seen:
                continue
            seen.add(sha)
            name = re.sub(r"\.[a-z0-9]+$", "", path.split("/")[-1], flags=re.I)
            context = "/".join(path.split("/")[:-1])
            kind = kind or kind_of(name, context)
            term, year = term_of(name)
            if not term:
                term, year = term_of(context)
            if key is None:
                unmapped[f"{repo}: {folder}"] = unmapped.get(f"{repo}: {folder}", 0) + 1
            papers.append({
                "s": src,
                "p": path,
                "c": key or "x:" + folder,
                "k": kind,
                "t": term,
                "y": year,
                "sol": 1 if re.search(r"solution|solved|soution|\bsol\b|answer|key\b", name, re.I) else 0,
                "lab": 1 if lab else 0,
            })
            kept += 1
        print(f"{repo}: {kept} papers", file=sys.stderr)

    out = {
        "generated": subprocess.run(["date", "-u", "+%Y-%m-%d"], capture_output=True, text=True).stdout.strip(),
        "sources": sources_out,
        "courses": {k: {"name": v[0], "code": v[1]} for k, v in COURSES.items()},
        "papers": papers,
    }
    with open(os.path.join(root, "src/data/pastPapers.json"), "w") as fh:
        json.dump(out, fh, separators=(",", ":"), ensure_ascii=False)
    print(f"total {len(papers)} papers from {len(sources_out)} repositories", file=sys.stderr)
    for k, v in sorted(unmapped.items()):
        print(f"  unmapped {v:4} {k}", file=sys.stderr)


if __name__ == "__main__":
    main()

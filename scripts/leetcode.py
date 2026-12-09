"""Build src/data/leetcode.json: every LeetCode problem's number, title,
link slug, difficulty, premium flag, category and topics. No statements.

Usage: python3 scripts/leetcode.py path/to/doocs/solution/result.json
"""
import json
import re
import sys
from datetime import date

source = json.load(open(sys.argv[1]))
extra = [
    {"frontend_question_id": "4138", "title_en": "Minimum Operations to Achieve at Least K Peaks II",
     "question_title_slug": "minimum-operations-to-achieve-at-least-k-peaks-ii", "difficulty_en": "Hard",
     "paid_only": True, "category": "Algorithms", "tags_en": []},
]
levels = {"Easy": 0, "Medium": 1, "Hard": 2}
categories = ["Algorithms", "Database", "JavaScript", "pandas", "Concurrency", "Shell"]


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


tags = {}
rows = []
seen = set()
for q in source + extra:
    number = int(q["frontend_question_id"])
    if number in seen:
        continue
    seen.add(number)
    topic_ids = []
    for name in q.get("tags_en") or []:
        if name not in tags:
            tags[name] = len(tags)
        topic_ids.append(tags[name])
    rows.append([
        number,
        q["title_en"].strip(),
        q["question_title_slug"],
        levels[q["difficulty_en"]],
        1 if q["paid_only"] else 0,
        categories.index(q["category"]),
        topic_ids,
    ])
rows.sort(key=lambda r: r[0])
out = {
    "updated": date.today().isoformat(),
    "categories": categories,
    "topics": [[name, slugify(name)] for name in tags],
    "problems": rows,
}
json.dump(out, open("src/data/leetcode.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(rows), "problems,", len(tags), "topics")

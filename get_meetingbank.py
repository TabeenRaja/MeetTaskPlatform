"""Download some MeetingBank test meetings and save them in the QMSum format, so that
   python manage.py eval_summary --dir ..\\MeetingBank\\test
works on them. Run from C:\\meeting-platform (not inside backend):
   pip install datasets
   python get_meetingbank.py            # 30 meetings
   python get_meetingbank.py 50         # 50 meetings
MeetingBank licence: CC BY-NC-SA 4.0 (fine for a university project). Cite Hu et al., ACL 2023."""
import json
import os
import re
import sys

from datasets import load_dataset

COUNT = int(sys.argv[1]) if len(sys.argv) > 1 else 30
OUT = os.path.join("MeetingBank", "test")

ds = load_dataset("huuuyeah/meetingbank", split="test")
print("Fields:", list(ds[0].keys()))
if "transcript" not in ds[0] or "summary" not in ds[0]:
    sys.exit("The dataset fields are not 'transcript' and 'summary'. Change the two names below to match the line above.")

os.makedirs(OUT, exist_ok=True)
saved = 0
for i, row in enumerate(ds.select(range(min(COUNT, len(ds))))):
    text, ref = (row["transcript"] or "").strip(), (row["summary"] or "").strip()
    if not text or not ref:
        continue
    sents = [s.strip() for s in re.split(r"(?<=[.?!])\s+", text) if len(s.split()) >= 2]
    data = {
        "meeting_transcripts": [{"speaker": "", "content": s} for s in sents],
        "general_query_list": [{"query": "Summarize the whole meeting", "answer": ref}],
    }
    with open(os.path.join(OUT, f"mb_{i:03d}.json"), "w", encoding="utf-8") as f:
        json.dump(data, f)
    saved += 1
print(f"Saved {saved} meetings in {OUT}")
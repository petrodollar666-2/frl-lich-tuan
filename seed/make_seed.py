"""Gộp 4 file JSON của một tuần thành seed-all.json để nạp bằng nút "📥 Tuần mới".
Chạy:  python3 make_seed.py   (trong thư mục seed/)"""
import json, time, pathlib
here = pathlib.Path(__file__).parent
now = int(time.time() * 1000)
out = {}
for path, f in [("week/current", "current.json"), ("week/events", "events.json"), ("week/events_full", "events_full.json")]:
    out[path] = {"json": json.dumps(json.loads((here / f).read_text(encoding="utf-8")), ensure_ascii=False), "at": now}
out["week/flags"] = dict(json.loads((here / "flags.json").read_text(encoding="utf-8")), at=now)
(here / "seed-all.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print("Đã ghi", here / "seed-all.json", {k: len(json.loads(v["json"])["items"]) if "json" in v and "items" in json.loads(v["json"]) else "" for k, v in out.items()})

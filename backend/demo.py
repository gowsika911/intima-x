"""Demo client. Start the server first:  uvicorn app.main:app   then run:  python demo.py"""
import json
import sys

import httpx

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
DAY, NIGHT, MORNING = "2026-12-12T14:00:00", "2026-12-12T23:30:00", "2026-12-13T07:30:00"
client = httpx.Client(base_url=BASE)


def send(user, text, at=DAY, **extra):
    return client.post("/alerts", json={"user_id": user, "text": text, "received_at": at, **extra})


def section(title):
    print(f"@@@ {title}")


section("1_api_request_response")
body = {"user_id": "student1", "text": "Server down in production"}
print("$ POST /alerts")
print("request :", json.dumps(body))
response = send("student1", body["text"])
print(f"response: {response.status_code} Created")
data = response.json()
keys = ("id", "urgency", "matched_rule", "needs_ml", "status", "delivered_via")
print(json.dumps({k: data[k] for k in keys}, indent=2))

section("2_urgency_classification")
print(f"{'urgency':<9}{'rule':<17}{'alert text'}")
for text in [
    "Server down in production",
    "Avasaram: lab venue maaridichu",
    "Exam hall ticket released",
    "Assignment due today at 5 PM",
    "Weekend sale: 50% discount",
    "Library will open at 9",
]:
    alert = send("student2", text).json()
    rule = alert["matched_rule"] or "none (needs ML)"
    print(f"{alert['urgency']:<9}{rule:<17}{text[:30]}")

section("3_duplicate_suppression")
texts = ["Reminder: Data Structures assignment is due today at 5 PM",
         "reminder: data structures assignment is due today at 5 pm",
         "Reminder: Data Structures assignment due today 5 PM",
         "Bus route changed for Sulur"]
for text in texts:
    alert = send("student3", text).json()
    detail = (
        f"duplicate_of={alert['duplicate_of']} ({alert['dedupe_kind']})"
        if alert["duplicate_of"]
        else ""
    )
    print(f"#{alert['id']:<3}{alert['status']:<11}{detail}")
    print(f"    {text[:52]}")

section("4_quiet_hours_and_fallback")
print("Quiet hours 22:00 to 07:00 (default)")
held = send("student4", "Library will open at 9", NIGHT).json()
crit = send("student4", "Security breach detected", NIGHT).json()
print(f"23:30 normal alert   -> {held['status']}")
print(f"23:30 critical alert -> {crit['status']} via {crit['delivered_via']}")
released = client.post("/users/student4/release", params={"now": MORNING}).json()
print(f"07:30 release        -> {[a['status'] for a in released]}")
fb = send("student4", "Exam timetable published", DAY, simulate_failures=["push"]).json()
print("Push channel fails:")
for attempt in client.get(f"/alerts/{fb['id']}/attempts").json():
    print(f"  {attempt['channel']:<6}{attempt['status']:<10}{attempt['error'] or ''}")
print("GET /metrics")
print(json.dumps(client.get("/metrics").json()))

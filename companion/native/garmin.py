#!/usr/bin/env python3
"""Garmin Connect helper for the Tabliss Plus companion.

  garmin.py login          interactive sign-in (email, password, MFA); saves tokens
  garmin.py steps [days]   print JSON daily steps for the last N days (default 7)

Tokens are stored in ~/.tabliss-companion/garmin-tokens (never your password).
Uses the unofficial `garminconnect` library (Garmin has no personal API keys).
"""
import json
import os
import sys
from datetime import date, timedelta
from getpass import getpass

TOKENS = os.path.expanduser(os.environ.get("TABLISS_GARMIN_TOKENS", "~/.tabliss-companion/garmin-tokens"))


def fail(code, message):
    print(json.dumps({"error": message, "code": code}))
    sys.exit(2)


try:
    from garminconnect import Garmin
except ImportError:
    fail("unavailable", "garminconnect is not installed. Run: npm run garmin:login")


def dump_tokens(api):
    os.makedirs(TOKENS, mode=0o700, exist_ok=True)
    for target in (getattr(api, "client", None), getattr(api, "garth", None)):
        if target is not None and hasattr(target, "dump"):
            target.dump(TOKENS)
            return
    raise RuntimeError("Could not save Garmin tokens")


def login():
    email = input("Garmin email: ").strip()
    password = getpass("Garmin password (not stored): ")
    api = Garmin(email=email, password=password, prompt_mfa=lambda: input("MFA code: ").strip())
    api.login()
    dump_tokens(api)
    print(f"Signed in. Tokens saved to {TOKENS}")


def client():
    if not os.path.isdir(TOKENS):
        fail("not_configured", "Garmin isn't connected yet. Run: npm run garmin:login")
    api = Garmin()
    try:
        api.login(TOKENS)
    except Exception as e:  # noqa: BLE001
        fail("permission_denied", f"Garmin sign-in expired: {e}. Run: npm run garmin:login")
    return api


def steps(days):
    api = client()
    end = date.today()
    start = end - timedelta(days=days - 1)
    rows = api.get_daily_steps(start.isoformat(), end.isoformat())
    out = [
        {
            "date": r.get("calendarDate"),
            "steps": r.get("totalSteps") or 0,
            "goal": r.get("stepGoal") or 0,
            "distanceM": r.get("totalDistance") or 0,
        }
        for r in rows
    ]
    # Today's number from the live summary is more up to date than the daily list.
    try:
        s = api.get_user_summary(end.isoformat())
        today = {"date": end.isoformat(), "steps": s.get("totalSteps") or 0, "goal": s.get("dailyStepGoal") or 0,
                 "distanceM": s.get("totalDistanceMeters") or 0}
        out = [d for d in out if d["date"] != today["date"]] + [today]
    except Exception:  # noqa: BLE001
        pass
    print(json.dumps({"days": out}))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "steps"
    if cmd == "login":
        login()
    elif cmd == "steps":
        steps(int(sys.argv[2]) if len(sys.argv) > 2 else 7)
    else:
        fail("bad_request", f"unknown command {cmd}")

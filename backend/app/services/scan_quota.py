import os
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.database import get_database


INDIA_TZ = ZoneInfo("Asia/Kolkata")
DAILY_SCAN_LIMIT = int(os.getenv("DAILY_SCAN_LIMIT", "15"))

if DAILY_SCAN_LIMIT < 1:
    raise ValueError("DAILY_SCAN_LIMIT must be at least 1")


def consume_daily_scan(user_id) -> dict:
    """
    Atomically reserve one scan for a user on the current
    India-local calendar day. The counter survives image deletion.
    """
    now_local = datetime.now(INDIA_TZ)
    day_key = now_local.date().isoformat()
    quota_id = f"{user_id}:{day_key}"

    collection = get_database()["daily_scan_usage"]

    # Initialize the day's counter if it doesn't already exist.
    try:
        collection.update_one(
            {"_id": quota_id},
            {
                "$setOnInsert": {
                    "user_id": user_id,
                    "date": day_key,
                    "count": 0,
                    "created_at": datetime.now(timezone.utc),
                }
            },
            upsert=True,
        )
    except DuplicateKeyError:
        # Another concurrent request initialized the same counter.
        pass

    # The conditional update prevents concurrent requests from
    # incrementing the counter past the configured limit.
    usage = collection.find_one_and_update(
        {
            "_id": quota_id,
            "count": {"$lt": DAILY_SCAN_LIMIT},
        },
        {"$inc": {"count": 1}},
        return_document=ReturnDocument.AFTER,
    )

    if usage is None:
        next_midnight = datetime.combine(
            date.fromisoformat(day_key) + timedelta(days=1),
            time.min,
            tzinfo=INDIA_TZ,
        )

        current = collection.find_one(
            {"_id": quota_id},
            {"count": 1},
        )

        used = current["count"] if current else DAILY_SCAN_LIMIT

        raise HTTPException(
            status_code=429,
            detail=(
                f"Daily scan limit reached ({DAILY_SCAN_LIMIT} scans). "
                f"You have used {used} scans today. "
                "Please try again after "
                f"{next_midnight.strftime('%d %b %Y, %I:%M %p IST')}."
            ),
        )

    return {
        "limit": DAILY_SCAN_LIMIT,
        "used": usage["count"],
        "remaining": DAILY_SCAN_LIMIT - usage["count"],
        "date": day_key,
    }
    
def ensure_daily_scan_available(user_id) -> dict:
    """
    Check whether the user has scans remaining today.
    This check does not consume a scan.
    """
    now_local = datetime.now(INDIA_TZ)
    day_key = now_local.date().isoformat()
    quota_id = f"{user_id}:{day_key}"

    collection = get_database()["daily_scan_usage"]

    usage = collection.find_one(
        {"_id": quota_id},
        {"count": 1},
    )

    used = int(usage.get("count", 0)) if usage else 0
    remaining = max(0, DAILY_SCAN_LIMIT - used)

    next_midnight = datetime.combine(
        now_local.date() + timedelta(days=1),
        time.min,
        tzinfo=INDIA_TZ,
    )

    if remaining <= 0:
        raise HTTPException(
            status_code=429,
            detail=(
                f"Daily scan limit reached ({DAILY_SCAN_LIMIT} scans). "
                f"You have used {used} scans today. "
                "Please try again after "
                f"{next_midnight.strftime('%d %b %Y, %I:%M %p IST')}."
            ),
        )

    return {
        "limit": DAILY_SCAN_LIMIT,
        "used": used,
        "remaining": remaining,
        "date": day_key,
    }

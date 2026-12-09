from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status
)

from bson import ObjectId

from app.database import get_database
from app.utils.security import get_current_user


router = APIRouter(
    prefix="/api/v1/alerts",
    tags=["Alerts"]
)


# ============================================================
# GET CURRENT USER ALERTS
# ============================================================

@router.get("")
def get_my_alerts(
    current_user: dict = Depends(get_current_user)
):

    db = get_database()

    alerts_collection = db["alerts"]

    alerts = alerts_collection.find(
        {
            "user_id": current_user["_id"]
        }
    ).sort(
        "created_at",
        -1
    )

    alert_list = []

    for alert in alerts:

        alert_list.append({
            "id": str(
                alert["_id"]
            ),

            "crop_id": str(
                alert["crop_id"]
            ),

            "image_id": str(
                alert["image_id"]
            ),

            "detection_id": str(
                alert["detection_id"]
            ),

            "condition": alert.get(
                "condition"
            ),

            "severity": alert.get(
                "severity"
            ),

            "title": alert.get(
                "title"
            ),

            "message": alert.get(
                "message"
            ),

            "created_at": alert.get(
                "created_at"
            ),

            "is_read": alert.get(
                "is_read",
                False
            )
        })

    return alert_list


# ============================================================
# MARK ALERT AS READ
# ============================================================

@router.patch("/{alert_id}/read")
def mark_alert_as_read(
    alert_id: str,
    current_user: dict = Depends(get_current_user)
):

    # --------------------------------------------------------
    # Validate alert ID
    # --------------------------------------------------------

    if not ObjectId.is_valid(alert_id):

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid alert ID"
        )

    db = get_database()

    alerts_collection = db["alerts"]

    # --------------------------------------------------------
    # Find alert belonging to current user
    # --------------------------------------------------------

    alert = alerts_collection.find_one(
        {
            "_id": ObjectId(alert_id),
            "user_id": current_user["_id"]
        }
    )

    if not alert:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    # --------------------------------------------------------
    # Mark as read
    # --------------------------------------------------------

    alerts_collection.update_one(
        {
            "_id": ObjectId(alert_id),
            "user_id": current_user["_id"]
        },
        {
            "$set": {
                "is_read": True
            }
        }
    )

    return {
        "message": "Alert marked as read",
        "alert_id": alert_id
    }
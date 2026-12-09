from fastapi import APIRouter, Depends

from app.database import get_database
from app.utils.security import get_current_user


router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Dashboard"]
)


@router.get("/summary")
def get_dashboard_summary(
    current_user: dict = Depends(get_current_user)
):

    db = get_database()

    detections_collection = db["detections"]
    alerts_collection = db["alerts"]
    crops_collection = db["crops"]

    # --------------------------------------------------------
    # Current user's detections
    # --------------------------------------------------------

    detections = detections_collection.find(
        {
            "user_id": current_user["_id"]
        }
    ).sort(
        "detected_at",
        -1
    )

    detection_list = list(detections)

    # --------------------------------------------------------
    # Total scans
    # --------------------------------------------------------

    total_scans = len(
        detection_list
    )

    # --------------------------------------------------------
    # Healthy vs issue scans
    # --------------------------------------------------------

    healthy_scans = 0
    issue_scans = 0

    disease_breakdown = {}

    severity_breakdown = {
        "Low": 0,
        "Medium": 0,
        "High": 0,
        "Unknown": 0
    }

    for detection in detection_list:

        predicted_class = detection.get(
            "predicted_class"
        )

        if predicted_class == "Healthy Leaf":

            healthy_scans += 1

        else:

            issue_scans += 1

            if predicted_class:
                disease_breakdown[predicted_class] = (
                    disease_breakdown.get(
                        predicted_class,
                        0
                    ) + 1
                )

        # ----------------------------------------------------
        # Severity
        # ----------------------------------------------------

        recommendation = detection.get(
            "recommendation",
            {}
        )

        rule_engine = recommendation.get(
            "rule_engine",
            {}
        )

        severity = rule_engine.get(
            "severity"
        )

        if severity in severity_breakdown:

            severity_breakdown[severity] += 1

        else:

            severity_breakdown["Unknown"] += 1

    # --------------------------------------------------------
    # Unread alerts
    # --------------------------------------------------------

    unread_alerts = alerts_collection.count_documents(
        {
            "user_id": current_user["_id"],
            "is_read": False
        }
    )

    # --------------------------------------------------------
    # Total alerts
    # --------------------------------------------------------

    total_alerts = alerts_collection.count_documents(
        {
            "user_id": current_user["_id"]
        }
    )

    # --------------------------------------------------------
    # Total crops
    # --------------------------------------------------------

    total_crops = crops_collection.count_documents(
        {
            "user_id": current_user["_id"]
        }
    )

    # --------------------------------------------------------
    # Recent detection
    # --------------------------------------------------------

    recent_detection = None

    if detection_list:

        detection = detection_list[0]

        recommendation = detection.get(
            "recommendation",
            {}
        )

        rule_engine = recommendation.get(
            "rule_engine",
            {}
        )

        recent_detection = {
            "detection_id": str(
                detection["_id"]
            ),

            "crop_id": str(
                detection["crop_id"]
            ),

            "image_id": str(
                detection["image_id"]
            ),

            "predicted_class": detection.get(
                "predicted_class"
            ),

            "confidence": detection.get(
                "confidence"
            ),

            "severity": rule_engine.get(
                "severity"
            ),

            "title": rule_engine.get(
                "title"
            ),

            "detected_at": detection.get(
                "detected_at"
            )
        }

    # --------------------------------------------------------
    # Return dashboard summary
    # --------------------------------------------------------

    return {
        "total_crops": total_crops,

        "total_scans": total_scans,

        "healthy_scans": healthy_scans,

        "issue_scans": issue_scans,

        "total_alerts": total_alerts,

        "unread_alerts": unread_alerts,

        "disease_breakdown": disease_breakdown,

        "severity_breakdown": severity_breakdown,

        "recent_detection": recent_detection
    }
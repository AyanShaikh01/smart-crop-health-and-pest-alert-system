from datetime import datetime, timezone


def create_alert(db, *, user_id, crop_id, image_id, detection_id, recommendation):
    """
    Create an alert from the hybrid recommendation.

    Alerts are generated for Medium and High severity.
    Low severity conditions do not generate alerts.
    """

    alerts_collection = db["alerts"]

    # --------------------------------------------------------
    # Get rule-engine recommendation
    # --------------------------------------------------------

    rule_engine = recommendation.get("rule_engine", {})

    severity = rule_engine.get("severity", "Unknown")

    # --------------------------------------------------------
    # Only Medium and High severity generate alerts
    # --------------------------------------------------------

    if severity not in {"Medium", "High"}:
        return None

    # --------------------------------------------------------
    # Prevent duplicate alerts for same detection
    # --------------------------------------------------------

    existing_alert = alerts_collection.find_one({"detection_id": detection_id})

    if existing_alert:

        return {"alert_id": str(existing_alert["_id"]), "created": False}

    # --------------------------------------------------------
    # Prefer AI farmer message when available
    # --------------------------------------------------------

    ai_enhanced = recommendation.get("ai_enhanced")

    if isinstance(ai_enhanced, dict) and ai_enhanced.get("farmer_message"):

        message = ai_enhanced["farmer_message"]

    else:

        actions = rule_engine.get("actions", [])

        message = " ".join(actions)

    # --------------------------------------------------------
    # Create alert document
    # --------------------------------------------------------

    alert_document = {
        "user_id": user_id,
        "crop_id": crop_id,
        "image_id": image_id,
        "detection_id": detection_id,
        "condition": rule_engine.get("condition"),
        "severity": severity,
        "title": rule_engine.get("title", "Crop Health Alert"),
        "message": message,
        "recommendation": recommendation,
        "created_at": datetime.now(timezone.utc),
        "is_read": False,
    }

    result = alerts_collection.insert_one(alert_document)

    return {"alert_id": str(result.inserted_id), "created": True}

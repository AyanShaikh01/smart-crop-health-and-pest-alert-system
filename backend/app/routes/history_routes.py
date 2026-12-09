from fastapi import APIRouter, Depends, HTTPException, status

from app.services.recommendation_agent import build_recommendation

from bson import ObjectId

from app.database import get_database
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/v1/history", tags=["History"])


# ============================================================
# GET MY DETECTION HISTORY
# ============================================================


@router.get("")
def get_detection_history(current_user: dict = Depends(get_current_user)):

    db = get_database()

    detections_collection = db["detections"]

    detections = detections_collection.find({"user_id": current_user["_id"]}).sort(
        "detected_at", -1
    )

    history = []

    for detection in detections:

        # ----------------------------------------------------
        # Get stored recommendation
        # ----------------------------------------------------

        recommendation = detection.get("recommendation")

        # ----------------------------------------------------
        # Handle older detections that do not have a
        # recommendation yet
        # ----------------------------------------------------

        if recommendation is None:

            rule_recommendation = build_recommendation(
                predicted_class=detection.get("predicted_class"),
                confidence=detection.get("confidence", 0),
                top_predictions=detection.get("top_predictions", []),
            )

            recommendation = {"rule_engine": rule_recommendation, "ai_enhanced": None}

            # Save upgraded recommendation
            detections_collection.update_one(
                {"_id": detection["_id"]}, {"$set": {"recommendation": recommendation}}
            )

        # ----------------------------------------------------
        # Handle detections that have an older flat
        # recommendation structure
        # ----------------------------------------------------

        elif "rule_engine" not in recommendation:

            recommendation = {"rule_engine": recommendation, "ai_enhanced": None}

            detections_collection.update_one(
                {"_id": detection["_id"]}, {"$set": {"recommendation": recommendation}}
            )

        # ----------------------------------------------------
        # Extract rule-engine and AI information
        # ----------------------------------------------------

        rule_engine = recommendation.get("rule_engine", {})

        ai_enhanced = recommendation.get("ai_enhanced")

        # ----------------------------------------------------
        # Add history item
        # ----------------------------------------------------

        history.append(
            {
                "detection_id": str(detection["_id"]),
                "crop_id": str(detection["crop_id"]),
                "image_id": str(detection["image_id"]),
                "predicted_class": detection.get("predicted_class"),
                "confidence": detection.get("confidence"),
                "severity": rule_engine.get("severity"),
                "title": rule_engine.get("title"),
                "rule_actions": rule_engine.get("actions", []),
                "ai_message": (
                    ai_enhanced.get("farmer_message")
                    if isinstance(ai_enhanced, dict)
                    else None
                ),
                "detected_at": detection.get("detected_at"),
                "status": detection.get("status"),
            }
        )

    return history


# ============================================================
# GET HISTORY FOR ONE CROP
# ============================================================


@router.get("/crops/{crop_id}")
def get_crop_history(crop_id: str, current_user: dict = Depends(get_current_user)):

    # --------------------------------------------------------
    # Validate crop ID
    # --------------------------------------------------------

    if not ObjectId.is_valid(crop_id):

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid crop ID"
        )

    db = get_database()

    crops_collection = db["crops"]
    detections_collection = db["detections"]

    # --------------------------------------------------------
    # Verify crop belongs to current user
    # --------------------------------------------------------

    crop = crops_collection.find_one(
        {"_id": ObjectId(crop_id), "user_id": current_user["_id"]}
    )

    if not crop:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Crop not found"
        )

    # --------------------------------------------------------
    # Get detections for this crop
    # --------------------------------------------------------

    detections = detections_collection.find(
        {"crop_id": ObjectId(crop_id), "user_id": current_user["_id"]}
    ).sort("detected_at", -1)

    history = []

    for detection in detections:

        # ----------------------------------------------------
        # Get stored recommendation
        # ----------------------------------------------------

        recommendation = detection.get("recommendation")

        # ----------------------------------------------------
        # Handle older detections that do not have a
        # recommendation yet
        # ----------------------------------------------------

        if recommendation is None:

            rule_recommendation = build_recommendation(
                predicted_class=detection.get("predicted_class"),
                confidence=detection.get("confidence", 0),
                top_predictions=detection.get("top_predictions", []),
            )

            recommendation = {"rule_engine": rule_recommendation, "ai_enhanced": None}

            # Save upgraded recommendation
            detections_collection.update_one(
                {"_id": detection["_id"]}, {"$set": {"recommendation": recommendation}}
            )

        # ----------------------------------------------------
        # Handle detections that have an older flat
        # recommendation structure
        # ----------------------------------------------------

        elif "rule_engine" not in recommendation:

            recommendation = {"rule_engine": recommendation, "ai_enhanced": None}

            detections_collection.update_one(
                {"_id": detection["_id"]}, {"$set": {"recommendation": recommendation}}
            )

        # ----------------------------------------------------
        # Extract rule-engine and AI information
        # ----------------------------------------------------

        rule_engine = recommendation.get("rule_engine", {})

        ai_enhanced = recommendation.get("ai_enhanced")

        # ----------------------------------------------------
        # Add history item
        # ----------------------------------------------------

        history.append(
            {
                "detection_id": str(detection["_id"]),
                "crop_id": crop_id,
                "image_id": str(detection["image_id"]),
                "predicted_class": detection.get("predicted_class"),
                "confidence": detection.get("confidence"),
                "severity": rule_engine.get("severity"),
                "title": rule_engine.get("title"),
                "rule_actions": rule_engine.get("actions", []),
                "ai_message": (
                    ai_enhanced.get("farmer_message")
                    if isinstance(ai_enhanced, dict)
                    else None
                ),
                "detected_at": detection.get("detected_at"),
                "status": detection.get("status"),
            }
        )

    return history

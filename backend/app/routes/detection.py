from pathlib import Path
import shutil
import tempfile

from fastapi import APIRouter, File, UploadFile, HTTPException, Depends

from app.services.ml_inference import predict_image
from app.services.recommendation_agent import build_recommendation
from app.services.ai_recommendation import enhance_recommendation
from app.services.alert_service import create_alert

from datetime import datetime, timezone
from app.services.scan_quota import consume_daily_scan
from bson import ObjectId
from app.database import get_database
from app.utils.security import get_current_user
from urllib.request import urlopen

router = APIRouter(prefix="/api/v1/detections", tags=["Detection"])


# ============================================================
# TEST / DIRECT IMAGE PREDICTION ENDPOINT
# ============================================================


@router.post("/predict")
async def predict_crop(
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):

    # --------------------------------------------------------
    # Validate file type
    # --------------------------------------------------------

    allowed_types = {"image/jpeg", "image/png", "image/webp"}

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, detail="Only JPEG, PNG and WEBP images are allowed."
        )

    # --------------------------------------------------------
    # Save uploaded image temporarily
    # --------------------------------------------------------

    suffix = Path(image.filename or "").suffix

    try:

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:

            shutil.copyfileobj(image.file, temp_file)

            temp_path = Path(temp_file.name)

        # ----------------------------------------------------
        # Run ML prediction
        # ----------------------------------------------------
        consume_daily_scan(current_user["_id"])
        result = predict_image(temp_path)

        return result

    finally:

        # ----------------------------------------------------
        # Remove temporary file
        # ----------------------------------------------------

        if "temp_path" in locals():
            temp_path.unlink(missing_ok=True)


# ============================================================
# STORED IMAGE → ML → RULE ENGINE → AI → ALERT
# ============================================================


@router.post("/{image_id}/predict")
async def predict_stored_image(
    image_id: str, current_user: dict = Depends(get_current_user)
):

    # --------------------------------------------------------
    # Validate image ID
    # --------------------------------------------------------

    if not ObjectId.is_valid(image_id):
        raise HTTPException(status_code=400, detail="Invalid image ID")

    db = get_database()

    images_collection = db["images"]
    detections_collection = db["detections"]

    # --------------------------------------------------------
    # Find image owned by current user
    # --------------------------------------------------------

    image_document = images_collection.find_one(
        {"_id": ObjectId(image_id), "user_id": current_user["_id"]}
    )

    if not image_document:

        raise HTTPException(status_code=404, detail="Image not found")

    # --------------------------------------------------------
    # Prevent unnecessary re-processing
    # --------------------------------------------------------

    existing_detection = detections_collection.find_one(
        {"image_id": image_document["_id"]}
    )

    if existing_detection:

        stored_recommendation = existing_detection.get("recommendation")

        # ----------------------------------------------------
        # Upgrade older detection documents
        # ----------------------------------------------------

        if stored_recommendation is None:

            rule_recommendation = build_recommendation(
                predicted_class=existing_detection["predicted_class"],
                confidence=existing_detection["confidence"],
                top_predictions=existing_detection.get("top_predictions", []),
            )

            ai_enhanced_recommendation = enhance_recommendation(rule_recommendation)

            stored_recommendation = {
                "rule_engine": rule_recommendation,
                "ai_enhanced": ai_enhanced_recommendation,
            }

            detections_collection.update_one(
                {"_id": existing_detection["_id"]},
                {"$set": {"recommendation": stored_recommendation}},
            )

        # ----------------------------------------------------
        # Return existing detection
        # ----------------------------------------------------

        return {
            "detection_id": str(existing_detection["_id"]),
            "image_id": image_id,
            "crop_id": str(image_document["crop_id"]),
            "predicted_class": existing_detection["predicted_class"],
            "confidence": existing_detection["confidence"],
            "top_predictions": existing_detection.get("top_predictions", []),
            "recommendation": stored_recommendation,
            "alert_id": None,
            "status": "completed",
            "message": "Image has already been processed",
        }
        
    # Reserve a scan before starting a new prediction.
    # Existing detections returned above do not consume a scan.
    consume_daily_scan(current_user["_id"])

    # --------------------------------------------------------
    # Update image status
    # --------------------------------------------------------

    images_collection.update_one(
        {"_id": image_document["_id"]}, {"$set": {"status": "processing"}}
    )

    temp_path = None

    try:

        # ----------------------------------------------------
        # Download image from Cloudinary
        # ----------------------------------------------------

        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as temp_file:

            temp_path = Path(temp_file.name)

            image_data = urlopen(
    image_document["image_url"],
    timeout=15,
).read()

            temp_file.write(image_data)

        # ----------------------------------------------------
        # Run ML inference
        # ----------------------------------------------------

        prediction = predict_image(temp_path)
        
        # ----------------------------------------------------
        # Reject images that are not suitable for analysis
        # ----------------------------------------------------

        if not prediction.get("accepted", True):

            images_collection.update_one(
                {"_id": image_document["_id"]},
                {"$set": {"status": "rejected"}},
            )

            return {
                "accepted": False,
                "image_id": image_id,
                "crop_id": str(image_document["crop_id"]),
                "status": "rejected",
                "message": prediction.get(
                    "message",
                    "Please upload a valid cotton-leaf image.",
                ),
                "validation_confidence": prediction.get(
                    "validation_confidence"
                ),
            }

        # ----------------------------------------------------
        # Build rule-based recommendation
        # ----------------------------------------------------

        rule_recommendation = build_recommendation(
            predicted_class=prediction["predicted_class"],
            confidence=prediction["confidence"],
            top_predictions=prediction.get("top_predictions", []),
        )

        # ----------------------------------------------------
        # AI enhancement
        # ----------------------------------------------------

        ai_enhanced_recommendation = enhance_recommendation(rule_recommendation)

        # ----------------------------------------------------
        # Combined recommendation
        # ----------------------------------------------------

        final_recommendation = {
            "rule_engine": rule_recommendation,
            "ai_enhanced": ai_enhanced_recommendation,
        }

        # ----------------------------------------------------
        # Save detection
        # ----------------------------------------------------

        detection_document = {
            "user_id": current_user["_id"],
            "crop_id": image_document["crop_id"],
            "image_id": image_document["_id"],
            "predicted_class": prediction["predicted_class"],
            "confidence": prediction["confidence"],
            "top_predictions": prediction.get("top_predictions", []),
            "recommendation": final_recommendation,
            "detected_at": datetime.now(timezone.utc),
            "status": "completed",
        }

        result = detections_collection.insert_one(detection_document)

        # ----------------------------------------------------
        # Create alert when required
        # ----------------------------------------------------

        alert_result = None

        try:

            alert_result = create_alert(
                db,
                user_id=current_user["_id"],
                crop_id=image_document["crop_id"],
                image_id=image_document["_id"],
                detection_id=result.inserted_id,
                recommendation=final_recommendation,
            )

        except Exception as alert_error:

            print("ALERT ERROR:", repr(alert_error))

        # ----------------------------------------------------
        # Update image status
        # ----------------------------------------------------

        images_collection.update_one(
            {"_id": image_document["_id"]},
            {"$set": {"status": "completed", "detection_id": result.inserted_id}},
        )

        # ----------------------------------------------------
        # Return result
        # ----------------------------------------------------

        return {
            "detection_id": str(result.inserted_id),
            "image_id": image_id,
            "crop_id": str(image_document["crop_id"]),
            "predicted_class": prediction["predicted_class"],
            "confidence": prediction["confidence"],
            "top_predictions": prediction.get("top_predictions", []),
            "recommendation": final_recommendation,
            "alert_id": (alert_result["alert_id"] if alert_result else None),
            "image_url": image_document["image_url"],
            "detected_at": detection_document["detected_at"],
            "status": "completed",
        }

    except HTTPException:
        raise

    except Exception as error:

        print("DETECTION ERROR:", repr(error))

        # ----------------------------------------------------
        # Mark image as failed
        # ----------------------------------------------------

        images_collection.update_one(
            {"_id": image_document["_id"]}, {"$set": {"status": "failed"}}
        )

        raise HTTPException(status_code=500, detail="Failed to process image")

    finally:

        # ----------------------------------------------------
        # Delete temporary file
        # ----------------------------------------------------

        if temp_path is not None:

            temp_path.unlink(missing_ok=True)

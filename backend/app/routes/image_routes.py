from datetime import datetime, timezone

from bson import ObjectId
from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status
)
from app.services.scan_quota import ensure_daily_scan_available
from app.database import get_database
from app.utils.security import get_current_user
from app.utils.cloudinary_config import upload_cotton_image


router = APIRouter(
    prefix="/images",
    tags=["Images"]
)

@router.post(
    "/crops/{crop_id}",
    status_code=status.HTTP_201_CREATED
)
def upload_crop_image(
    crop_id: str,
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(crop_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid crop ID"
        )

    db = get_database()

    crops_collection = db["crops"]
    images_collection = db["images"]

    crop = crops_collection.find_one({
        "_id": ObjectId(crop_id),
        "user_id": current_user["_id"]
    })

    if not crop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Crop not found"
        )

    allowed_types = [
        "image/jpeg",
        "image/png"
    ]

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG and PNG images are allowed"
        )
        
     # Check quota before storing anything in Cloudinary or MongoDB.
    ensure_daily_scan_available(current_user["_id"])

    try:
        upload_result = upload_cotton_image(
            image.file
        )

    except Exception as error:
        print("CLOUDINARY ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload image"
        )

    image_document = {
        "user_id": current_user["_id"],
        "crop_id": ObjectId(crop_id),
        "image_url": upload_result["secure_url"],
        "public_id": upload_result["public_id"],
        "status": "pending",
        "uploaded_at": datetime.now(timezone.utc)
    }

    result = images_collection.insert_one(
        image_document
    )

    return {
        "id": str(result.inserted_id),
        "crop_id": crop_id,
        "image_url": upload_result["secure_url"],
        "public_id": upload_result["public_id"],
        "status": "pending",
        "message": "Cotton image uploaded successfully"
    }
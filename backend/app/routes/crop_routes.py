from datetime import datetime, timezone
from fastapi import APIRouter, Depends, status
from app.database import get_database
from app.schemas.crop_schema import CropCreate, CropResponse
from app.utils.security import get_current_user
from bson import ObjectId
from fastapi import HTTPException
from app.utils.cloudinary_config import delete_cotton_image

router = APIRouter(
    prefix="/crops",
    tags=["Crops"]
)

@router.post(
    "",
    response_model=CropResponse,
    status_code=status.HTTP_201_CREATED
)
def create_crop(
    crop: CropCreate,
    current_user: dict = Depends(get_current_user)
):

    db = get_database()
    crops_collection = db["crops"]

    crop_document = {
        "user_id": current_user["_id"],
        "crop_name": "Cotton",
        "variety": crop.variety,
        "location": crop.location,
        "planting_date": crop.planting_date.isoformat()
        if crop.planting_date
        else None,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }

    result = crops_collection.insert_one(crop_document)

    return {
        "id": str(result.inserted_id),
        "crop_name": "Cotton",
        "variety": crop.variety,
        "location": crop.location,
        "planting_date": crop.planting_date
    }

@router.get(
    "",
    response_model=list[CropResponse]
)
def get_my_crops(
    current_user: dict = Depends(get_current_user)
):

    db = get_database()
    crops_collection = db["crops"]

    crops = crops_collection.find({
        "user_id": current_user["_id"]
    })

    crop_list = []

    for crop in crops:
        crop_list.append({
            "id": str(crop["_id"]),
            "crop_name": crop["crop_name"],
            "variety": crop.get("variety"),
            "location": crop.get("location"),
            "planting_date": crop.get("planting_date")
        })

    return crop_list

@router.get(
    "/{crop_id}",
    response_model=CropResponse
)
def get_crop_by_id(
    crop_id: str,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(crop_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid crop ID"
        )

    db = get_database()
    crops_collection = db["crops"]

    crop = crops_collection.find_one({
        "_id": ObjectId(crop_id),
        "user_id": current_user["_id"]
    })

    if not crop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Crop not found"
        )

    return {
        "id": str(crop["_id"]),
        "crop_name": crop["crop_name"],
        "variety": crop.get("variety"),
        "location": crop.get("location"),
        "planting_date": crop.get("planting_date")
    }


@router.put(
    "/{crop_id}",
    response_model=CropResponse
)
def update_crop(
    crop_id: str,
    crop: CropCreate,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(crop_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid crop ID"
        )

    db = get_database()
    crops_collection = db["crops"]

    existing_crop = crops_collection.find_one({
        "_id": ObjectId(crop_id),
        "user_id": current_user["_id"]
    })

    if not existing_crop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Crop not found"
        )

    update_data = {
        "variety": crop.variety,
        "location": crop.location,
        "planting_date": (
            crop.planting_date.isoformat()
            if crop.planting_date
            else None
        ),
        "updated_at": datetime.now(timezone.utc)
    }

    crops_collection.update_one(
        {
            "_id": ObjectId(crop_id),
            "user_id": current_user["_id"]
        },
        {
            "$set": update_data
        }
    )

    updated_crop = crops_collection.find_one({
        "_id": ObjectId(crop_id),
        "user_id": current_user["_id"]
    })

    return {
        "id": str(updated_crop["_id"]),
        "crop_name": updated_crop["crop_name"],
        "variety": updated_crop.get("variety"),
        "location": updated_crop.get("location"),
        "planting_date": updated_crop.get("planting_date")
    }

@router.delete(
    "/{crop_id}",
    status_code=status.HTTP_200_OK
)
def delete_crop(
    crop_id: str,
    current_user: dict = Depends(get_current_user),
):
    if not ObjectId.is_valid(crop_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid crop ID",
        )

    db = get_database()
    crop_object_id = ObjectId(crop_id)

    crops_collection = db["crops"]
    images_collection = db["images"]

    # Confirm that this crop belongs to the current user.
    crop = crops_collection.find_one({
        "_id": crop_object_id,
        "user_id": current_user["_id"],
    })

    if not crop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Crop not found",
        )

    related_filter = {
        "user_id": current_user["_id"],
        "crop_id": crop_object_id,
    }

    # Load image records before deleting any database records.
    image_documents = list(
        images_collection.find(
            related_filter,
            {"public_id": 1},
        )
    )

    # Fail safely if an image cannot be identified in Cloudinary.
    missing_ids = [
        str(image["_id"])
        for image in image_documents
        if not image.get("public_id")
    ]

    if missing_ids:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Crop deletion paused because some associated images "
                "are missing their Cloudinary public IDs. "
                "The database records were retained."
            ),
        )

    # Delete cloud assets first. Keep database records if this fails
    # so the operation can be retried.
    for image in image_documents:
        try:
            delete_cotton_image(image["public_id"])
        except Exception as error:
            print(
                "CLOUDINARY DELETE ERROR:",
                str(image.get("_id")),
                repr(error),
            )

            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=(
                    "Could not remove all associated images from "
                    "Cloudinary. The crop and its database records "
                    "were retained. Please retry deletion."
                ),
            ) from error

    # Remove database records only after all cloud deletions succeed.
    db["alerts"].delete_many(related_filter)
    db["detections"].delete_many(related_filter)
    images_collection.delete_many(related_filter)

    crops_collection.delete_one({
        "_id": crop_object_id,
        "user_id": current_user["_id"],
    })

    return {
        "message": (
            "Crop, associated Cloudinary images, "
            "and database records deleted successfully"
        )
    }
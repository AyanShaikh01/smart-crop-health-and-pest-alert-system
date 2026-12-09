import os
import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv

load_dotenv()

CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME")
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY")
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET")

if not all([
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
]):
    raise RuntimeError("Cloudinary configuration is missing")

cloudinary.config(
    cloud_name=CLOUDINARY_CLOUD_NAME,
    api_key=CLOUDINARY_API_KEY,
    api_secret=CLOUDINARY_API_SECRET,
    secure=True,
)


def upload_cotton_image(file):
    result = cloudinary.uploader.upload(
        file,
        folder="schpas/cotton_images",
        resource_type="image",
    )

    if not result.get("secure_url") or not result.get("public_id"):
        raise RuntimeError("Cloudinary upload returned incomplete metadata")

    return result


def delete_cotton_image(public_id: str) -> dict:
    if not public_id or not isinstance(public_id, str):
        raise ValueError("A valid Cloudinary public_id is required")

    result = cloudinary.uploader.destroy(
        public_id,
        resource_type="image",
        invalidate=True,
    )

    # Treat an already-deleted asset as success, so a retry is safe.
    if result.get("result") not in {"ok", "not found"}:
        raise RuntimeError(
            f"Cloudinary deletion was unsuccessful: {result}"
        )

    return result
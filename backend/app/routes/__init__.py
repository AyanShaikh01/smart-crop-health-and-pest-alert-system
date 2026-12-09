from fastapi import APIRouter, HTTPException, status

from app.database import get_database
from app.schemas.user_schema import UserCreate, UserResponse
from app.utils.security import hash_password


router = APIRouter(
    prefix="/users",
    tags=["Users"]
)

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(user: UserCreate):

    db = get_database()
    users_collection = db["users"]

    existing_user = users_collection.find_one({
        "email": user.email
    })

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User with this email already exists"
        )

    hashed_password = hash_password(user.password)

    user_document = {
        "name": user.name,
        "email": user.email,
        "password": hashed_password
    }

    users_collection.insert_one(user_document)

    return {
        "name": user.name,
        "email": user.email
    }
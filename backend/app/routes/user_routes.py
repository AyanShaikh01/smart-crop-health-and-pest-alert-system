from fastapi import APIRouter, HTTPException, status, Depends
from pymongo.errors import DuplicateKeyError
from app.utils.email import send_verification_email

from app.database import get_database
from app.schemas.user_schema import (
    UserCreate,
    UserResponse,
    UserLogin,
    TokenResponse,
    VerifyEmail,
    ResendVerificationCode,
)
from app.utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    generate_verification_code,
    hash_verification_code,
    verify_verification_code,
    get_verification_expiry,
)
import time

router = APIRouter(prefix="/users", tags=["Users"])


@router.post(
    "/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
def register_user(user: UserCreate):

    db = get_database()
    users_collection = db["users"]

    existing_user = users_collection.find_one({"email": str(user.email)})

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User with this email already exists",
        )

    hashed_password = hash_password(user.password)
    verification_code = generate_verification_code()
    hashed_verification_code = hash_verification_code(verification_code)
    verification_code_expires = get_verification_expiry()
    verification_code_sent_at = int(time.time())

    user_document = {
        "name": user.name,
        "email": str(user.email),
        "password": hashed_password,
        "email_verified": False,
        "verification_code": hashed_verification_code,
        "verification_code_expires": verification_code_expires,
        "verification_code_sent_at": verification_code_sent_at,
    }

    try:
     result = users_collection.insert_one(user_document)

    except DuplicateKeyError:
     raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="User with this email already exists"
    )


    try:
     send_verification_email(
        str(user.email),
        verification_code
    )

    except Exception as error:

     users_collection.delete_one({
        "_id": result.inserted_id
    })

     raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Failed to send verification email"
    )

    return {"name": user.name, "email": user.email}


@router.post("/login", response_model=TokenResponse)
def login_user(credentials: UserLogin):

    db = get_database()
    users_collection = db["users"]

    user = users_collection.find_one({"email": str(credentials.email)})

    if not user:
     raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password"
    )


    password_valid = verify_password(credentials.password, user["password"])

    if not password_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password"
        )

    if not user.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before logging in",
        )

    access_token = create_access_token(str(user["_id"]))

    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def get_my_profile(current_user: dict = Depends(get_current_user)):

    return {"name": current_user["name"], "email": current_user["email"]}


@router.post("/verify-email")
def verify_email(data: VerifyEmail):

    db = get_database()
    users_collection = db["users"]

    user = users_collection.find_one({"email": str(data.email)})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    if user.get("email_verified"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already verified"
        )

    stored_code = user.get("verification_code")
    expires_at = user.get("verification_code_expires")

    if not stored_code or not expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code not available",
        )

    if int(time.time()) > expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired",
        )

    code_valid = verify_verification_code(data.code, stored_code)

    if not code_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification code"
        )

    users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {"email_verified": True},
            "$unset": {"verification_code": "",
             "verification_code_expires": "",
             "verification_code_sent_at": ""
             },
        },
    )

    return {"message": "Email verified successfully"}


@router.post("/resend-verification-code")
def resend_verification_code(
    data: ResendVerificationCode
):

    db = get_database()
    users_collection = db["users"]

    user = users_collection.find_one({
        "email": str(data.email)
    })

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.get("email_verified"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already verified"
        )

    last_sent_at = user.get("verification_code_sent_at")

    if last_sent_at:
        seconds_since_last_code = (
            int(time.time()) - last_sent_at
        )

        if seconds_since_last_code < 60:

            remaining_seconds = (
                60 - seconds_since_last_code
            )

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"Please wait {remaining_seconds} "
                    "seconds before requesting another code"
                )
            )

    verification_code = generate_verification_code()

    hashed_code = hash_verification_code(
        verification_code
    )

    expires_at = get_verification_expiry()
    sent_at = int(time.time())

    try:
        send_verification_email(
            str(data.email),
            verification_code
        )

    except Exception as error:

        print("EMAIL ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send verification email"
        )

    users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "verification_code": hashed_code,
                "verification_code_expires": expires_at,
                "verification_code_sent_at": sent_at
            }
        }
    )

    return {
        "message": "Verification code sent successfully"
    }

from pathlib import Path
import numpy as np
import tensorflow as tf


# ============================================================
# PATHS AND CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[3]

MODEL_DIR = PROJECT_ROOT / "ML" / "models"

MODEL_PATH = (
    MODEL_DIR / "cotton_efficientnet_b0_fine_tuned.keras"
)

VALIDATOR_MODEL_PATH = (
    MODEL_DIR / "cotton_leaf_validator.keras"
)

CLASS_NAMES = [
    "Bacterial Blight",
    "Curl Virus",
    "Healthy Leaf",
    "Herbicide Growth Damage",
    "Leaf Hopper Jassids",
    "Leaf Redding",
    "Leaf Variegation",
]

IMAGE_SIZE = (224, 224)

# Initial threshold selected from validation experiments.
VALID_COTTON_THRESHOLD = 0.80


# ============================================================
# LOAD MODELS
# ============================================================

if not MODEL_PATH.is_file():
    raise FileNotFoundError(
        f"Disease classification model not found: {MODEL_PATH}"
    )

if not VALIDATOR_MODEL_PATH.is_file():
    raise FileNotFoundError(
        f"Cotton-leaf validator not found: "
        f"{VALIDATOR_MODEL_PATH}"
    )

print("Loading EfficientNetB0 disease classifier...")

model = tf.keras.models.load_model(MODEL_PATH)

print("Disease classifier loaded successfully.")

print("Loading cotton-leaf validator...")

validator_model = tf.keras.models.load_model(
    VALIDATOR_MODEL_PATH
)

print("Cotton-leaf validator loaded successfully.")


# ============================================================
# PREDICTION FUNCTION
# ============================================================

def predict_image(image_path: str | Path) -> dict:

    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    # --------------------------------------------------------
    # LOAD AND PREPARE IMAGE
    # --------------------------------------------------------

    image = tf.keras.utils.load_img(
        image_path,
        target_size=IMAGE_SIZE,
        color_mode="rgb",
    )

    image_array = tf.keras.utils.img_to_array(image)
    image_array = np.expand_dims(image_array, axis=0)

    # --------------------------------------------------------
    # STAGE 1: VALIDATE INPUT
    # --------------------------------------------------------

    validation_scores = validator_model.predict(
        image_array,
        verbose=0,
    )[0]

    # Fixed class order from validator training:
    # index 0 = not_cotton_leaf
    # index 1 = cotton_leaf

    not_cotton_score = float(validation_scores[0])
    cotton_leaf_score = float(validation_scores[1])

    if cotton_leaf_score < VALID_COTTON_THRESHOLD:
        return {
            "accepted": False,
            "message": (
                "This image may not be a valid cotton-leaf "
                "image. Please upload a clear image of a "
                "cotton leaf for disease analysis."
            ),
            "validation_confidence": round(
                cotton_leaf_score, 4
            ),
            "predicted_class": None,
            "confidence": None,
            "top_predictions": [],
        }

    # --------------------------------------------------------
    # STAGE 2: EXISTING EFFICIENTNETB0 CLASSIFIER
    # --------------------------------------------------------

    predictions = model.predict(
        image_array,
        verbose=0,
    )

    probabilities = predictions[0]

    predicted_index = int(np.argmax(probabilities))

    confidence = float(probabilities[predicted_index])

    predicted_class = CLASS_NAMES[predicted_index]

    # --------------------------------------------------------
    # TOP 3 DISEASE PREDICTIONS
    # --------------------------------------------------------

    top_indices = np.argsort(probabilities)[-3:][::-1]

    top_predictions = [
        {
            "class_name": CLASS_NAMES[int(index)],
            "confidence": round(
                float(probabilities[index]), 4
            ),
        }
        for index in top_indices
    ]

    return {
        "accepted": True,
        "predicted_class": predicted_class,
        "confidence": round(confidence, 4),
        "validation_confidence": round(
            cotton_leaf_score, 4
        ),
        "top_predictions": top_predictions,
    }
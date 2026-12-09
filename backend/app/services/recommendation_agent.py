from app.services.recommendation import get_base_recommendation

# These are project decision rules.
# They are not model accuracy values.
LOW_CONFIDENCE_THRESHOLD = 0.60
MODERATE_CONFIDENCE_THRESHOLD = 0.80
CLOSE_PREDICTION_GAP = 0.15


def build_recommendation(
    predicted_class: str, confidence: float, top_predictions: list
) -> dict:

    base = get_base_recommendation(predicted_class)

    # --------------------------------------------------------
    # Basic confidence analysis
    # --------------------------------------------------------

    confidence_level = "high"

    if confidence < LOW_CONFIDENCE_THRESHOLD:
        confidence_level = "low"

    elif confidence < MODERATE_CONFIDENCE_THRESHOLD:
        confidence_level = "moderate"

    # --------------------------------------------------------
    # Check whether another prediction is close
    # --------------------------------------------------------

    competing_prediction = None

    if len(top_predictions) >= 2:

        second_prediction = top_predictions[1]

        second_class = second_prediction.get("class_name")
        second_confidence = second_prediction.get("confidence", 0)

        prediction_gap = confidence - second_confidence

        if prediction_gap <= CLOSE_PREDICTION_GAP:
            competing_prediction = {
                "class": second_class,
                "confidence": second_confidence,
                "gap": prediction_gap,
            }

    # --------------------------------------------------------
    # Build warning / interpretation
    # --------------------------------------------------------

    warning = None

    if confidence_level == "low":

        warning = (
            "The model confidence is low. Treat this result as an "
            "initial indication and inspect the crop again before "
            "taking treatment action."
        )

    elif competing_prediction:

        warning = (
            f"The prediction is relatively close to another class "
            f"({competing_prediction['class']}). "
            "Further crop inspection is recommended before making "
            "condition-specific treatment decisions."
        )

    # --------------------------------------------------------
    # Final recommendation
    # --------------------------------------------------------

    return {
        "source": "rule_engine",
        "condition": predicted_class,
        "confidence": round(confidence, 4),
        "confidence_level": confidence_level,
        "severity": base["severity"],
        "title": base["title"],
        "actions": base["actions"],
        "warning": warning,
        "competing_prediction": competing_prediction,
    }

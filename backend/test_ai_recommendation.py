from app.services.ai_recommendation import enhance_recommendation

test_recommendation = {
    "condition": "Leaf Redding",
    "confidence": 0.91,
    "confidence_level": "high",
    "severity": "Medium",
    "title": "Leaf Reddening Detected",
    "actions": [
        "Check nitrogen and magnesium nutrition.",
        "Inspect soil moisture and drainage conditions.",
        "Check for water stress or waterlogging.",
        "Inspect plants for sucking-pest activity.",
        "Correct confirmed nutrient or water-management problems.",
    ],
    "warning": None,
}


result = enhance_recommendation(test_recommendation)


print("\nAI RESULT:\n")

print(result)

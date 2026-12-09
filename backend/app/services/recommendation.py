RECOMMENDATIONS = {
    "Bacterial Blight": {
        "title": "Bacterial Blight Detected",
        "severity": "High",
        "actions": [
            "Inspect the affected plants and surrounding leaves.",
            "Remove severely affected plant material where appropriate.",
            "Maintain field sanitation and avoid prolonged leaf wetness.",
            "Follow locally recommended bacterial-blight management practices.",
        ],
    },
    "Curl Virus": {
        "title": "Cotton Leaf Curl Virus Risk Detected",
        "severity": "High",
        "actions": [
            "Inspect affected plants carefully.",
            "Monitor the crop for whitefly activity.",
            "Remove infected plants where appropriate.",
            "Control weeds and alternate hosts around the crop.",
            "Follow locally recommended vector-management practices.",
        ],
    },
    "Healthy Leaf": {
        "title": "Healthy Leaf",
        "severity": "Low",
        "actions": [
            "Continue regular crop monitoring.",
            "Maintain balanced crop nutrition.",
            "Maintain suitable irrigation and drainage.",
            "Continue routine pest scouting.",
        ],
    },
    "Herbicide Growth Damage": {
        "title": "Possible Herbicide Growth Damage",
        "severity": "Medium",
        "actions": [
            "Review recent herbicide applications.",
            "Check the product, application rate and timing.",
            "Check for spray drift or overlapping application.",
            "Avoid unnecessary additional chemical applications.",
            "Monitor new growth for recovery.",
        ],
    },
    "Leaf Hopper Jassids": {
        "title": "Leaf Hopper Jassids Detected",
        "severity": "Medium",
        "actions": [
            "Scout the crop carefully for jassid population and feeding damage.",
            "Monitor infestation levels regularly.",
            "Use integrated pest-management practices.",
            "Apply control measures according to locally recommended thresholds.",
        ],
    },
    "Leaf Redding": {
        "title": "Leaf Reddening Detected",
        "severity": "Medium",
        "actions": [
            "Check nitrogen and magnesium nutrition.",
            "Inspect soil moisture and drainage conditions.",
            "Check for water stress or waterlogging.",
            "Inspect plants for sucking-pest activity.",
            "Correct confirmed nutrient or water-management problems.",
        ],
    },
    "Leaf Variegation": {
        "title": "Leaf Variegation Detected",
        "severity": "Medium",
        "actions": [
            "Inspect the affected and healthy plants for comparison.",
            "Check for nutrient imbalance.",
            "Check for pest damage or herbicide exposure.",
            "Check for environmental stress.",
            "Seek further agricultural assessment if symptoms persist.",
        ],
    },
}


def get_base_recommendation(predicted_class: str) -> dict:
    """
    Return the predefined recommendation for a model prediction.
    """

    return RECOMMENDATIONS.get(
        predicted_class,
        {
            "title": "Further Inspection Required",
            "severity": "Unknown",
            "actions": [
                "The detected class does not have a configured recommendation.",
                "Inspect the crop further before taking treatment action.",
            ],
        },
    )

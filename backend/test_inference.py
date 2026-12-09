from pathlib import Path
from app.services.ml_inference import predict_image


IMAGE_PATH = Path(
    r"C:\Users\ACER\Desktop\Major Project files\split\test\Bacterial Blight\BBC00061.jpg"
)


result = predict_image(
    IMAGE_PATH
)


print("\n==============================")
print("PREDICTION RESULT")
print("==============================")

print(
    f"Predicted class: "
    f"{result['predicted_class']}"
)

print(
    f"Confidence: "
    f"{result['confidence'] * 100:.2f}%"
)

print("\nTop predictions:")

for prediction in result["top_predictions"]:

    print(
        f"{prediction['class_name']}: "
        f"{prediction['confidence'] * 100:.2f}%"
    )
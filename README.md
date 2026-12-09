# SMART CROP HEALTH AND PEST ALERT SYSTEM (SCHPAS)

SMART CROP HEALTH AND PEST ALERT SYSTEM (SCHPAS) is an AI-powered web application designed to support cotton crop health monitoring and help identify possible leaf diseases from uploaded images. The system combines deep learning, image validation, crop records, and AI-assisted recommendations.

The image analysis workflow uses two separate models. A MobileNetV2-based input validator first checks whether an uploaded image is suitable for cotton-leaf analysis. Images identified as non-cotton leaves are rejected before disease classification. Accepted images are processed by a fine-tuned EfficientNetB0 model, which classifies the leaf into one of seven supported categories: Bacterial Blight, Curl Virus, Healthy Leaf, Herbicide Growth Damage, Leaf Hopper Jassids, Leaf Redding, and Leaf Variegation. This two-stage approach helps prevent unrelated images from being passed directly to the disease classifier.

SCHPAS provides a user interface for managing crop information and submitting leaf images for analysis. Users can review prediction results, confidence information, recommendations, and previous detection records. The application also includes crop monitoring features, alert management, and a daily scan limit. AI-assisted recommendations are generated through the backend's recommendation service, with Gemini used to enhance the guidance where configured.

The application follows a full-stack architecture. The frontend is built with React, TypeScript, and Vite, providing the interface for authentication, crop management, image submission, results, history, and alerts. The backend is developed with Python and FastAPI, exposing API endpoints and coordinating authentication, image processing, model inference, recommendations, and data operations. MongoDB stores application data, while Cloudinary handles uploaded image storage. JWT-based authentication protects user-specific functionality.

The repository contains the application source code, trained production models required for inference, supporting model metadata, dependency files, and environment variable templates. Sensitive credentials and local environment files should be configured separately and are not included.

SCHPAS demonstrates how computer vision and web technologies can assist cotton growers and other users in reviewing crop images and organizing crop-health information. Its purpose is to provide an accessible digital tool for preliminary cotton-leaf condition identification and related recommendations. Model predictions should be treated as decision-support information rather than a substitute for expert field assessment.



## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS

### Backend
- Python 3.12
- FastAPI
- MongoDB
- JWT Authentication (HS256)
- Argon2id Password Hashing (pwdlib)
- SMTP Email Integration

### Machine Learning & AI
- TensorFlow
- Keras
- EfficientNetB0 – Cotton Leaf Disease Classification
- MobileNetV2 – Cotton Leaf Input Validation
- Google Gemini API – AI-Assisted Recommendations

### Cloud Services
- Cloudinary – Image Storage
- MongoDB – Application Data Storage

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import numpy as np
import tensorflow as tf
import json
import io

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


model = tf.keras.models.load_model("waste_classifier.keras", compile=False)
with open("class_names.json") as f:
    class_names = json.load(f)

IMG_SIZE = (224, 224)

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        image = image.resize(IMG_SIZE)

        img_array = np.array(image)
        img_array = np.expand_dims(img_array, axis=0)

        predictions = model.predict(img_array)[0]

        score = float(np.max(predictions))
        label_index = int(np.argmax(predictions))
        label = class_names[label_index]

        # 🔥 DEBUG (garde temporairement)
        print("LABEL =", label)
        print("SCORE =", score)

        # 🔥 MAPPING MÉTIER

        # ORGANIC
        if label in ["compost"]:
            return {
                "predictedType": "ORGANIC_FOOD",
                "recyclable": True,
                "confidence": score,
                "recommendedTreatment": "COMPOSTING",
                "recommendationReason": "Organic waste detected"
            }

        # NON ORGANIC
        elif label in ["plastic", "glass", "metal", "cardboard", "paper"]:
            return {
                "predictedType": "NON_ORGANIC",
                "recyclable": True,
                "confidence": score,
                "recommendedTreatment": "SECONDARY_RECYCLING",
                "recommendationReason": "Recyclable material detected"
            }

        # OTHER
        elif label in ["trash"]:
            return {
                "predictedType": "OTHER",
                "recyclable": False,
                "confidence": score,
                "recommendedTreatment": "PARTIAL_REJECTION",
                "recommendationReason": "Non-recyclable waste"
            }

        # fallback
        else:
            return {
                "predictedType": "OTHER",
                "recyclable": False,
                "confidence": score,
                "recommendedTreatment": "PARTIAL_REJECTION",
                "recommendationReason": "Unknown material"
            }

    except Exception as e:
        return {"error": str(e)}
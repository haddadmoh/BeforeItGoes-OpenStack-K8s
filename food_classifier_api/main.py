"""
Food Classifier API — Inference Service
Serves predictions from the model trained on Kaggle.
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import os

app = FastAPI(
    title="Food Classifier API",
    description="ML inference service for BeforeItGoes — Trained on Kaggle",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────────────────────────────────────
# Load the model trained on Kaggle
# ──────────────────────────────────────────────
MODEL_PATH = "food_classifier_model.pkl"
if not os.path.exists(MODEL_PATH):
    raise RuntimeError(f"❌ {MODEL_PATH} not found. Download it from Kaggle first.")

model = joblib.load(MODEL_PATH)
print(f"✅ Model loaded from {MODEL_PATH}")
print(f"📚 Model classes: {model.classes_}")

# ──────────────────────────────────────────────
# Impact factors (FAO / ADEME Agribalyse)
# ──────────────────────────────────────────────
IMPACT_FACTORS = {
    "BREAD":      {"co2PerKg": 1.5,  "waterPerKg": 1600, "mealsPerKg": 2.5},
    "MEAT":       {"co2PerKg": 27.0, "waterPerKg": 15000, "mealsPerKg": 2.0},
    "POULTRY":    {"co2PerKg": 6.9,  "waterPerKg": 4300, "mealsPerKg": 2.0},
    "FISH":       {"co2PerKg": 5.4,  "waterPerKg": 3700, "mealsPerKg": 2.0},
    "DAIRY":      {"co2PerKg": 3.2,  "waterPerKg": 1000, "mealsPerKg": 2.5},
    "VEGETABLES": {"co2PerKg": 0.5,  "waterPerKg": 300,  "mealsPerKg": 2.0},
    "FRUITS":     {"co2PerKg": 0.4,  "waterPerKg": 900,  "mealsPerKg": 2.0},
    "PREPARED":   {"co2PerKg": 3.0,  "waterPerKg": 1800, "mealsPerKg": 2.0},
    "CEREALS":    {"co2PerKg": 1.4,  "waterPerKg": 1600, "mealsPerKg": 3.0},
    "OTHER":      {"co2PerKg": 2.5,  "waterPerKg": 1500, "mealsPerKg": 2.0},
}

# ──────────────────────────────────────────────
# Schemas
# ──────────────────────────────────────────────
class ClassifyRequest(BaseModel):
    name: str

class ImpactFactors(BaseModel):
    co2PerKg: float
    waterPerKg: float
    mealsPerKg: float

class ClassifyResponse(BaseModel):
    name: str
    category: str
    confidence: float
    factors: ImpactFactors

# ──────────────────────────────────────────────
# Endpoints
# ──────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "service": "Food Classifier API",
        "status": "running",
        "model_source": "Kaggle notebook",
        "categories": list(IMPACT_FACTORS.keys())
    }

@app.post("/classify", response_model=ClassifyResponse)
def classify(req: ClassifyRequest):
    if not req.name or not req.name.strip():
        raise HTTPException(status_code=400, detail="Name cannot be empty")

    name_clean = req.name.lower().strip()
    category = model.predict([name_clean])[0]
    confidence = float(model.predict_proba([name_clean]).max())
    factors = IMPACT_FACTORS.get(category, IMPACT_FACTORS["OTHER"])

    return ClassifyResponse(
        name=req.name,
        category=category,
        confidence=round(confidence, 3),
        factors=ImpactFactors(**factors)
    )

@app.get("/categories")
def list_categories():
    return IMPACT_FACTORS
from fastapi import FastAPI
import joblib
import pandas as pd

app = FastAPI()

model = joblib.load("model.pkl")
encoders = joblib.load("encoders.pkl")

@app.get("/")
def home():
    return {"message": "API Recommendation is running"}

@app.post("/predict")
def predict(data: dict):

    df = pd.DataFrame([data])

    for col in ["role", "last_plan_type"]:
        df[col] = encoders[col].transform(df[col])

    prediction = model.predict(df)[0]

    predicted_plan = encoders["recommended_plan"].inverse_transform([prediction])[0]

    return {
        "recommended_plan": predicted_plan
    }
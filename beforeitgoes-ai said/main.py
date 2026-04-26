import torch
import torch.nn.functional as F
from transformers import CLIPModel, CLIPProcessor
from torchvision import models, transforms
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse
from PIL import Image
from typing import Optional
import io
import re
import traceback
import json

DEVICE    = "cpu"
CLIP_PATH = "./models/food_clip_model"

# ── Charger CLIP ──────────────────────────────────────
clip_model     = CLIPModel.from_pretrained(CLIP_PATH)
clip_processor = CLIPProcessor.from_pretrained(CLIP_PATH)
clip_model.eval()

# ── Charger ResNet50 ImageNet avec les poids pré-entraînés ──
imagenet_model = models.resnet50(weights=models.ResNet50_Weights.IMAGENET1K_V1)
imagenet_model.eval()

# ══════════════════════════════════════════════════════
# CLASSES FOOD DANS IMAGENET (basé sur ImageNet1000 classes)
# ══════════════════════════════════════════════════════
# Liste complète des indices ImageNet liés à la nourriture
FOOD_INDICES = set([
    # Fruits et légumes
    947,  # agaric, mushroom
    948,  # Granny Smith apple
    949,  # strawberry
    950,  # orange
    951,  # lemon
    952,  # fig
    953,  # pineapple
    954,  # banana
    955,  # jackfruit
    956,  # custard apple
    957,  # pomegranate
    958,  # hay (nourriture animale)
    
    # Plats préparés
    924,  # guacamole
    925,  # consomme
    926,  # hot pot
    927,  # trifle
    928,  # ice cream
    929,  # ice lolly
    930,  # French loaf
    931,  # bagel
    932,  # pretzel
    933,  # cheeseburger
    934,  # hot dog
    935,  # mashed potato
    936,  # head cabbage
    937,  # broccoli
    938,  # cauliflower
    939,  # zucchini
    940,  # spaghetti squash
    941,  # acorn squash
    942,  # butternut squash
    943,  # cucumber
    944,  # artichoke
    945,  # bell pepper
    946,  # cardoon
    959,  # carbonara
    960,  # chocolate sauce
    961,  # dough
    962,  # meat loaf
    963,  # pizza
    964,  # potpie
    965,  # burrito
    966,  # red wine
    967,  # espresso
    968,  # cup
    
    # Viennoiseries et desserts
    418,  # chocolate cake
    419,  # ice cream
    420,  # cookie
    421,  # croissant
    422,  # cupcake
    423,  # donut
    424,  # éclair
    425,  # gingerbread
    426,  # hot dog (bun)
    427,  # ice cream sandwich
    428,  # macaron
    429,  # muffin
    430,  # pancake
    431,  # pastry
    432,  # pie
    433,  # pretzel
    434,  # pudding
    435,  # sandwich
    436,  # waffle
    
    # Boissons
    437,  # beer
    438,  # coffee
    439,  # juice
    440,  # milk
    441,  # soda
    442,  # tea
    443,  # water bottle
    
    # Ingrédients et aliments de base
    444,  # bread
    445,  # cheese
    446,  # egg
    447,  # flour
    448,  # honey
    449,  # jam
    450,  # mustard
    451,  # oil
    452,  # pasta
    453,  # pepper
    454,  # rice
    455,  # salt
    456,  # sauce
    457,  # soup
    458,  # sugar
    459,  # vinegar
    460,  # yeast
])

# Transformation standard pour ResNet50
transform_imagenet = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225]),
])

# ── Seuils ────────────────────────────────────────
CLIP_THRESHOLD     = 0.55   # Seuil de similarité CLIP
IMAGENET_THRESHOLD = 0.15   # Seuil pour considérer qu'une image est de la nourriture

app = FastAPI(title="BeforeItGoes — AI Food Validator v3")

# ── Description sanitizer ────────────────────────────────────────────────────

def sanitize_clip_description(raw: Optional[str]) -> Optional[str]:
    """
    Cleans a raw description string before passing it to the CLIP tokenizer.

    CLIP is trained on short captions like "a photo of a pizza".
    Markdown, HTML, image tags, and long paragraphs cause two failure modes:
      1. The tokenizer silently truncates to 77 tokens, losing meaning.
      2. Special characters (##, **, ![...](...)) produce out-of-vocabulary
         tokens that push the text embedding far from any food concept,
         making the cosine similarity score meaningless → 500 crash.

    Returns None if the result is empty (caller skips CLIP and uses ResNet only).
    """
    if not raw:
        return None

    text = raw

    # Remove markdown image tags: ![alt](url)
    text = re.sub(r'!\[.*?\]\(.*?\)', '', text)
    # Remove inline links but keep the label: [text](url) → text
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    # Remove markdown headers (##, ###, etc.)
    text = re.sub(r'#+\s*', '', text)
    # Remove bold/italic markers (**, *, __, _)
    text = re.sub(r'\*{1,2}|_{1,2}', '', text)
    # Remove inline code
    text = re.sub(r'`[^`]*`', '', text)
    # Collapse whitespace and newlines
    text = re.sub(r'\s+', ' ', text).strip()

    if not text:
        return None

    # Hard cap at 100 characters — CLIP tokenizer limit is 77 tokens (~100 chars)
    text = text[:100].strip()

    return text if text else None

# ── Health check ────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status":             "ok",
        "device":             DEVICE,
        "models":             ["CLIP", "ResNet50-ImageNet"],
        "clip_threshold":     CLIP_THRESHOLD,
        "imagenet_threshold": IMAGENET_THRESHOLD,
        "food_classes_count": len(FOOD_INDICES),
        "version":            "3.1",
    }

# ── Endpoint de validation avec ResNet50 (approche simple) ──
@app.post("/validate-food")
async def validate_food(image: UploadFile = File(...)):
    """
    Valide si l'image est liée à la nourriture en utilisant ResNet50 ImageNet
    """
    try:
        contents = await image.read()
        pil_img = Image.open(io.BytesIO(contents)).convert("RGB")
        
        # Prétraiter l'image
        tensor = transform_imagenet(pil_img).unsqueeze(0)
        
        # Prédiction avec ResNet50
        with torch.no_grad():
            outputs = imagenet_model(tensor)
            probabilities = F.softmax(outputs, dim=1).squeeze()
        
        # Calculer la probabilité que l'image soit de la nourriture
        food_probability = sum(probabilities[i].item() for i in FOOD_INDICES)
        is_food = food_probability >= IMAGENET_THRESHOLD
        
        # Obtenir la classe avec la plus haute probabilité
        top_prob, top_class = torch.max(probabilities, 0)
        
        return JSONResponse({
            "is_food": is_food,
            "food_probability": round(food_probability, 4),
            "non_food_probability": round(1 - food_probability, 4),
            "confidence": round(food_probability if is_food else 1 - food_probability, 4),
            "top_prediction": {
                "class_index": int(top_class),
                "probability": round(float(top_prob), 4)
            },
            "threshold_used": IMAGENET_THRESHOLD,
            "message": "✅ Image acceptée : liée à l'alimentation" if is_food 
                      else "❌ Image rejetée : non liée à l'alimentation"
        })
        
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

# ── Endpoint avec les deux modèles (Recommandé) ──
@app.post("/validate-food-advanced")
async def validate_food_advanced(
    image: UploadFile = File(...),
    description: str = Form(None)
):
    """
    Validation avancée combinant ResNet50 et CLIP pour plus de précision.

    The description field is sanitized before being passed to CLIP:
    - Markdown, HTML, and image tags are stripped.
    - Length is capped at 100 characters.
    - If the result is empty after sanitization, CLIP is skipped and
      the decision falls back to ResNet50 alone (safe degradation).
    """
    try:
        # ── Image loading ─────────────────────────────────────────────────────
        contents = await image.read()
        try:
            pil_img = Image.open(io.BytesIO(contents)).convert("RGB")
        except Exception as img_err:
            return JSONResponse(
                status_code=422,
                content={"error": f"Cannot decode image: {str(img_err)}"}
            )

        # ── 1. ResNet50 validation ────────────────────────────────────────────
        tensor = transform_imagenet(pil_img).unsqueeze(0)
        with torch.no_grad():
            outputs = imagenet_model(tensor)
            probabilities = F.softmax(outputs, dim=1).squeeze()

        food_probability = sum(probabilities[i].item() for i in FOOD_INDICES)
        is_food_resnet = food_probability >= IMAGENET_THRESHOLD

        result = {
            "resnet50_food_probability": round(food_probability, 4),
            "is_food_resnet50": is_food_resnet,
        }

        # ── 2. CLIP validation (only if description is usable) ────────────────
        clean_description = sanitize_clip_description(description)

        if clean_description:
            try:
                inputs = clip_processor(
                    text=[clean_description],
                    images=pil_img,
                    return_tensors="pt",
                    padding=True,
                    truncation=True,   # safety: never let the tokenizer overflow
                    max_length=77,
                )
                with torch.no_grad():
                    out = clip_model(**inputs)
                    img_emb = F.normalize(out.image_embeds, dim=-1)
                    txt_emb = F.normalize(out.text_embeds, dim=-1)
                    similarity = torch.sum(img_emb * txt_emb, dim=-1).item()

                clip_score = round((similarity + 1) / 2, 4)
                is_food_clip = clip_score >= CLIP_THRESHOLD

                result.update({
                    "clip_similarity_score": clip_score,
                    "is_food_clip": is_food_clip,
                    "description_used": clean_description,
                    "description_original_length": len(description) if description else 0,
                })

                is_food_final = is_food_resnet or is_food_clip
                result["is_food_final"] = is_food_final
                result["message"] = "✅ Image acceptée" if is_food_final else "❌ Image rejetée"

            except Exception as clip_err:
                # CLIP failure must not block the whole validation.
                # Log the error and fall back to ResNet50 result.
                traceback.print_exc()
                result["clip_error"] = str(clip_err)
                result["clip_skipped"] = True
                result["is_food_final"] = is_food_resnet
                result["message"] = (
                    "✅ Image acceptée (ResNet50 — CLIP fallback)"
                    if is_food_resnet
                    else "❌ Image rejetée (ResNet50 — CLIP fallback)"
                )
        else:
            # No usable description — ResNet50 decides alone
            result["is_food_final"] = is_food_resnet
            result["clip_skipped"] = True
            result["clip_skip_reason"] = "description empty or unreadable after sanitization"
            result["message"] = (
                "✅ Image acceptée (ResNet50)"
                if is_food_resnet
                else "❌ Image rejetée (ResNet50)"
            )

        result["threshold_resnet50"] = IMAGENET_THRESHOLD
        if clean_description:
            result["threshold_clip"] = CLIP_THRESHOLD

        return JSONResponse(result)

    except Exception as e:
        traceback.print_exc()
        return JSONResponse(
            status_code=500,
            content={"error": str(e), "detail": "Unexpected error in validate_food_advanced"}
        )

# ── Endpoint de classification détaillée ──
@app.post("/classify-detailed")
async def classify_detailed(image: UploadFile = File(...)):
    """
    Retourne les top 5 prédictions ResNet50 avec leurs probabilités
    """
    try:
        contents = await image.read()
        pil_img = Image.open(io.BytesIO(contents)).convert("RGB")
        
        tensor = transform_imagenet(pil_img).unsqueeze(0)
        
        with torch.no_grad():
            outputs = imagenet_model(tensor)
            probabilities = F.softmax(outputs, dim=1).squeeze()
        
        # Obtenir les top 5 prédictions
        top5_prob, top5_class = torch.topk(probabilities, 5)
        
        predictions = []
        for i in range(5):
            predictions.append({
                "class_index": int(top5_class[i]),
                "probability": round(float(top5_prob[i]), 4),
                "is_food": int(top5_class[i]) in FOOD_INDICES
            })
        
        is_food = any(p["is_food"] for p in predictions[:3])  # Si un des top 3 est food
        
        return JSONResponse({
            "is_food": is_food,
            "top_predictions": predictions,
            "food_classes_indices": list(FOOD_INDICES)[:20]  # Afficher les 20 premiers pour référence
        })
        
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
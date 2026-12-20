from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from rag_engine import generate_daily_advice, chat_with_kb
from config import SPECIES_KB_MAP

app = FastAPI(title="渔业智能助手")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")


class DailyRequest(BaseModel):
    species: str
    city: str


class ChatRequest(BaseModel):
    species: str
    question: str


@app.post("/api/daily-advice")
def daily_advice(req: DailyRequest):
    if req.species not in SPECIES_KB_MAP:
        raise HTTPException(status_code=400, detail=f"不支持的品种：{req.species}")
    try:
        advice = generate_daily_advice(req.species, req.city)
        return {"species": req.species, "city": req.city, "advice": advice}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
def chat(req: ChatRequest):
    if req.species not in SPECIES_KB_MAP:
        raise HTTPException(status_code=400, detail=f"不支持的品种：{req.species}")
    try:
        answer = chat_with_kb(req.species, req.question)
        return {"species": req.species, "answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
def health():
    return {"status": "ok"}
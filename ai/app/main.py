from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import prediction, chatbot, recommendation, reports
from app.config import settings

app = FastAPI(
    title="Smart Business AI Service",
    version="1.0.0",
    description="ML predictions, LLM chatbot, analytics, and report generation",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prediction.router, prefix="/predict", tags=["Predictions"])
app.include_router(chatbot.router, prefix="/chat", tags=["Chatbot"])
app.include_router(recommendation.router, prefix="/recommendations", tags=["Recommendations"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "smart-business-ai"}

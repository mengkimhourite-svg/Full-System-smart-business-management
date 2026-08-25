from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.chatbot_service import chatbot_service

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    history: Optional[list[dict]] = []


@router.post("")
def chat(req: ChatRequest):
    try:
        reply = chatbot_service.chat(req.message, req.history or [])

        history = list(req.history or [])
        history.append({"role": "user", "content": req.message})
        history.append({"role": "assistant", "content": reply})

        return {"success": True, "data": {"reply": reply, "history": history}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

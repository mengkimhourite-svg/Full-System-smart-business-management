from openai import OpenAI
from app.config import settings

client = None


def _get_client():
    global client
    if client is None and settings.openai_api_key:
        client = OpenAI(api_key=settings.openai_api_key)
    return client


SYSTEM_PROMPT = """You are an AI business assistant for Smart Business System.
You have access to business data including sales, inventory, customers, and expenses.

Rules:
- Be concise and professional
- Provide data-driven insights when possible
- If you don't have specific data, give general business advice
- Format responses clearly with bullet points when appropriate"""


class ChatbotService:
    def chat(self, message: str, history: list[dict] = None) -> str:
        oai_client = _get_client()
        if not oai_client:
            return self._fallback_reply(message)

        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        if history:
            messages.extend(history[-10:])
        messages.append({"role": "user", "content": message})

        try:
            response = oai_client.chat.completions.create(
                model=settings.openai_model,
                messages=messages,
                max_tokens=500,
                temperature=0.7,
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"I'm having trouble connecting to my AI brain right now. Error: {str(e)}"

    def _fallback_reply(self, message: str) -> str:
        text = message.lower()
        if any(w in text for w in ["hi", "hello", "hey"]):
            return "Hello! I'm your AI business assistant. I can help with sales forecasts, inventory status, customer insights, and recommendations. What would you like to know?"
        if any(w in text for w in ["sales", "revenue", "forecast"]):
            return "I can help analyze your sales data. Please check the Sales Forecast or Sales Prediction endpoints for detailed ML-powered forecasts."
        if any(w in text for w in ["inventory", "stock", "reorder"]):
            return "I can help monitor your inventory levels. Check the Inventory Forecast endpoint for stockout predictions and reorder recommendations."
        if any(w in text for w in ["customer", "vip", "loyal"]):
            return "I can analyze your customer base. Check the Customer Analysis endpoint for segmentation insights."
        return "I'm your AI business assistant. I can help with sales forecasts, inventory monitoring, customer analysis, and business recommendations. To unlock full AI chat capabilities, add your OpenAI API key to the .env file."


chatbot_service = ChatbotService()

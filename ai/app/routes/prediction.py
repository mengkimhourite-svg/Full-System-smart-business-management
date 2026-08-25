from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from app.services.sales_prediction import sales_prediction_service
from app.services.inventory_prediction import inventory_prediction_service

router = APIRouter()


class SalesPredictionRequest(BaseModel):
    days: int = Field(30, ge=1, le=365)
    historical_data: Optional[list[dict]] = None


class InventoryPredictionRequest(BaseModel):
    horizon_days: int = Field(30, ge=1, le=180)
    inventory_items: Optional[list[dict]] = None
    sales_data: Optional[list[dict]] = None


@router.post("/sales")
def predict_sales(req: SalesPredictionRequest):
    try:
        if req.historical_data:
            result = sales_prediction_service.predict_from_data(req.historical_data, req.days)
        else:
            result = sales_prediction_service.predict_from_db(req.days)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/inventory")
def predict_inventory(req: InventoryPredictionRequest):
    try:
        if req.inventory_items and req.sales_data:
            result = inventory_prediction_service.predict_from_data(
                req.inventory_items, req.sales_data, req.horizon_days
            )
        else:
            result = inventory_prediction_service.predict_from_db(req.horizon_days)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

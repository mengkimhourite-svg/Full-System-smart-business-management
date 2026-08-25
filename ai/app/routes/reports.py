from fastapi import APIRouter, HTTPException
from typing import Optional
from app.services.analytics_service import analytics_service
from app.services.report_generator import report_generator

router = APIRouter()


@router.get("/monthly")
def monthly_report(year: Optional[int] = None, month: Optional[int] = None):
    try:
        result = analytics_service.get_monthly_report(year, month)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/summary")
def report_summary():
    try:
        result = analytics_service.get_summary()
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sales")
def sales_report(days: int = 30):
    try:
        result = report_generator.generate_sales_report(days)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/inventory")
def inventory_report():
    try:
        result = report_generator.generate_inventory_report()
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/profit-loss")
def profit_loss_report(months: int = 6):
    try:
        result = report_generator.generate_profit_loss(months)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/expenses")
def expenses_report(months: int = 6):
    try:
        result = report_generator.generate_expenses_report(months)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/kpi")
def kpi():
    try:
        result = analytics_service.get_kpi()
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/top-products")
def top_products(limit: int = 10):
    try:
        result = analytics_service.get_top_products(limit)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/revenue-trends")
def revenue_trends(months: int = 12):
    try:
        result = analytics_service.get_revenue_trends(months)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

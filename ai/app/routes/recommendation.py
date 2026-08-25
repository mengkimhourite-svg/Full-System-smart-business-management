from fastapi import APIRouter, HTTPException
from app.services.inventory_prediction import inventory_prediction_service
from app.services.customer_analysis import customer_analysis_service

router = APIRouter()


@router.get("")
def get_recommendations():
    try:
        items = inventory_prediction_service.predict_from_db(horizon_days=30)
        at_risk = [i for i in items.get("items", []) if i.get("at_risk")]

        recs = []
        for item in at_risk[:5]:
            recs.append(
                f"Restock \"{item['name']}\" — only {item['current_quantity']} left, "
                f"estimated {item['days_until_stockout']} days until stockout."
            )

        if not recs:
            recs = [
                "All inventory levels look healthy.",
                "Consider running a promotion on slow-moving products.",
                "Re-engage inactive customers with a targeted campaign.",
                "Review pricing strategy for top-selling items.",
            ]

        analysis = customer_analysis_service.analyze_from_db()
        for insight in analysis.get("insights", [])[:2]:
            recs.append(insight)

        return {"success": True, "data": {"recommendations": recs}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

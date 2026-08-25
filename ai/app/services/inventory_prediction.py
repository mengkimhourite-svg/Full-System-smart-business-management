from app.ml_models.inventory_model import InventoryPredictor
from app.database import fetch_all


class InventoryPredictionService:
    def __init__(self):
        self.predictor = InventoryPredictor()

    def predict_from_data(
        self, inventory_items: list[dict], sales_data: list[dict], horizon_days: int = 30
    ) -> dict:
        items = self.predictor.predict(inventory_items, sales_data, horizon_days)
        at_risk_count = sum(1 for i in items if i["at_risk"])
        return {
            "horizon_days": horizon_days,
            "total_items": len(items),
            "at_risk_count": at_risk_count,
            "items": items,
        }

    def predict_from_db(self, horizon_days: int = 30) -> dict:
        inventory = fetch_all(
            """
            SELECT i.id, i.product_id, i.quantity, i.reorder_level,
                   p.name, p.sku
            FROM inventory i
            JOIN products p ON p.id = i.product_id
            """
        )
        sales = fetch_all(
            """
            SELECT si.product_id, SUM(si.quantity) AS quantity
            FROM sale_items si
            JOIN sales s ON s.id = si.sale_id
            WHERE s.status = 'completed'
              AND s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
            GROUP BY si.product_id
            """
        )
        if not inventory:
            return {"error": "No inventory data found", "items": [], "at_risk_count": 0}

        items = self.predictor.predict(inventory, sales, horizon_days)
        at_risk_count = sum(1 for i in items if i["at_risk"])
        return {
            "horizon_days": horizon_days,
            "total_items": len(items),
            "at_risk_count": at_risk_count,
            "items": items,
        }


inventory_prediction_service = InventoryPredictionService()

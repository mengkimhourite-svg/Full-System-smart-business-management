from app.ml_models.sales_model import SalesForecaster
from app.database import fetch_all


class SalesPredictionService:
    def __init__(self):
        self.forecaster = SalesForecaster()

    def predict_from_data(self, historical_data: list[dict], days: int = 30) -> dict:
        self.forecaster.fit(historical_data)
        return self.forecaster.predict(days)

    def predict_from_db(self, days: int = 30) -> dict:
        rows = fetch_all(
            """
            SELECT DATE(created_at) AS date, SUM(total) AS revenue
            FROM sales
            WHERE status = 'completed'
              AND created_at >= DATE_SUB(NOW(), INTERVAL 180 DAY)
            GROUP BY DATE(created_at)
            ORDER BY date
            """
        )
        if not rows:
            return {"error": "No sales data found", "predictions": [], "summary": {}}

        data = [{"date": str(r["date"]), "revenue": float(r["revenue"])} for r in rows]
        self.forecaster.fit(data)
        return self.forecaster.predict(days)


sales_prediction_service = SalesPredictionService()

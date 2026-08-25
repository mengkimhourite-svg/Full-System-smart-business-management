import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing


class SalesForecaster:
    def __init__(self):
        self.model = None
        self.fitted = False

    def fit(self, sales_data: list[dict]):
        df = pd.DataFrame(sales_data)
        if df.empty or len(df) < 7:
            return False

        df["date"] = pd.to_datetime(df["date"])
        df = df.sort_values("date").set_index("date")
        ts = df["revenue"].resample("D").sum().fillna(0)

        if ts.sum() == 0:
            return False

        try:
            self.model = ExponentialSmoothing(
                ts, trend="add", seasonal=None, damped_trend=True
            ).fit(optimized=True)
            self.fitted = True
            return True
        except Exception:
            self.model = None
            self.fitted = False
            return False

    def predict(self, days: int = 30) -> dict:
        if not self.fitted:
            return {"error": "Model not fitted", "predictions": []}

        forecast = self.model.forecast(days)
        predictions = [
            {"date": str(date.date()), "predicted_revenue": round(float(val), 2)}
            for date, val in forecast.items()
        ]

        avg_daily = round(float(forecast.mean()), 2)
        total = round(float(forecast.sum()), 2)
        std = float(forecast.std())
        mean = float(forecast.mean())
        confidence = round(max(0, min(1, 1 - (std / mean))) if mean > 0 else 0, 3)

        return {
            "predictions": predictions,
            "summary": {
                "avg_daily_revenue": avg_daily,
                "total_predicted_revenue": total,
                "confidence": confidence,
                "days": days,
            },
        }

    def fit_monthly(self, monthly_data: list[dict]) -> bool:
        df = pd.DataFrame(monthly_data)
        if df.empty or len(df) < 3:
            return False

        df["month"] = pd.to_datetime(df["month"])
        df = df.sort_values("month").set_index("month")
        ts = df["revenue"].resample("ME").sum().fillna(0)

        if ts.sum() == 0:
            return False

        try:
            self.model = ExponentialSmoothing(
                ts, trend="add", seasonal=None, damped_trend=True
            ).fit(optimized=True)
            self.fitted = True
            return True
        except Exception:
            self.model = None
            self.fitted = False
            return False

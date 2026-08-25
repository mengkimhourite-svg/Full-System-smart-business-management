import numpy as np


class InventoryPredictor:
    def __init__(self, velocity_window_days: int = 30):
        self.velocity_window_days = velocity_window_days

    def predict(
        self, inventory_items: list[dict], sales_data: list[dict], horizon_days: int = 30
    ) -> list[dict]:
        product_sales = {}
        for sale in sales_data:
            pid = sale["product_id"]
            product_sales[pid] = product_sales.get(pid, 0) + sale["quantity"]

        results = []
        for item in inventory_items:
            pid = item["product_id"]
            qty = item["quantity"]
            reorder = item["reorder_level"]
            sold = product_sales.get(pid, 0)

            velocity = sold / self.velocity_window_days if self.velocity_window_days > 0 else 0

            days_until_reorder = (
                max(0, (qty - reorder) / velocity) if velocity > 0 else None
            )
            days_until_stockout = max(0, qty / velocity) if velocity > 0 else None

            predicted_stock = max(0, qty - velocity * horizon_days)
            at_risk = days_until_reorder is not None and days_until_reorder <= horizon_days

            confidence = self._calc_confidence(sold, self.velocity_window_days)

            results.append({
                "product_id": pid,
                "name": item.get("name", ""),
                "sku": item.get("sku", ""),
                "current_quantity": qty,
                "reorder_level": reorder,
                "avg_daily_outflow": round(velocity, 3),
                "days_until_reorder": None if days_until_reorder is None else int(np.ceil(days_until_reorder)),
                "days_until_stockout": None if days_until_stockout is None else int(np.ceil(days_until_stockout)),
                "predicted_stock_after_horizon": round(predicted_stock, 1),
                "at_risk": at_risk,
                "confidence": confidence,
            })

        results.sort(key=lambda x: (not x["at_risk"], x["days_until_reorder"] or 999))
        return results

    def _calc_confidence(self, total_sold: int, window_days: int) -> float:
        if total_sold == 0:
            return 0.5
        if total_sold > window_days * 5:
            return 0.9
        if total_sold > window_days * 2:
            return 0.75
        if total_sold > window_days:
            return 0.6
        return 0.5

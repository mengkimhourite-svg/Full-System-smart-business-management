from app.database import fetch_all, fetch_one
from datetime import datetime, timedelta
from collections import defaultdict


class AnalyticsService:
    def get_kpi(self) -> dict:
        today = datetime.now().date()
        thirty_days_ago = today - timedelta(days=30)
        sixty_days_ago = today - timedelta(days=60)

        current_period = fetch_one(
            """
            SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
            FROM sales WHERE status = 'completed'
              AND DATE(created_at) >= %s
            """,
            (str(thirty_days_ago),),
        )
        prev_period = fetch_one(
            """
            SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
            FROM sales WHERE status = 'completed'
              AND DATE(created_at) >= %s AND DATE(created_at) < %s
            """,
            (str(sixty_days_ago), str(thirty_days_ago)),
        )

        total_customers = fetch_one("SELECT COUNT(*) AS cnt FROM customers")
        new_customers = fetch_one(
            "SELECT COUNT(*) AS cnt FROM customers WHERE created_at >= %s",
            (str(thirty_days_ago),),
        )

        low_stock = fetch_one(
            "SELECT COUNT(*) AS cnt FROM inventory WHERE quantity <= reorder_level"
        )

        cur_rev = float(current_period["revenue"])
        prev_rev = float(prev_period["revenue"])
        cur_orders = int(current_period["orders"])
        prev_orders = int(prev_period["orders"])

        return {
            "revenue": {
                "current": round(cur_rev, 2),
                "previous": round(prev_rev, 2),
                "change_pct": round(((cur_rev - prev_rev) / max(prev_rev, 1)) * 100, 1),
            },
            "orders": {
                "current": cur_orders,
                "previous": prev_orders,
                "change_pct": round(((cur_orders - prev_orders) / max(prev_orders, 1)) * 100, 1),
            },
            "customers": {
                "total": int(total_customers["cnt"]),
                "new_last_30_days": int(new_customers["cnt"]),
            },
            "inventory": {
                "low_stock_items": int(low_stock["cnt"]),
            },
        }

    def get_top_products(self, limit: int = 10) -> list[dict]:
        return fetch_all(
            """
            SELECT p.name, p.sku, SUM(si.quantity) AS total_sold,
                   SUM(si.quantity * si.unit_price) AS total_revenue
            FROM sale_items si
            JOIN products p ON p.id = si.product_id
            JOIN sales s ON s.id = si.sale_id AND s.status = 'completed'
            WHERE s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
            GROUP BY p.id, p.name, p.sku
            ORDER BY total_revenue DESC
            LIMIT %s
            """,
            (limit,),
        )

    def get_revenue_trends(self, months: int = 12) -> dict:
        rows = fetch_all(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS month,
                   SUM(total) AS revenue, COUNT(*) AS orders
            FROM sales
            WHERE status = 'completed'
              AND created_at >= DATE_SUB(NOW(), INTERVAL %s MONTH)
            GROUP BY month
            ORDER BY month
            """,
            (months,),
        )
        labels = [r["month"] for r in rows]
        revenue = [float(r["revenue"]) for r in rows]
        orders = [int(r["orders"]) for r in rows]
        return {"labels": labels, "revenue": revenue, "orders": orders}

    def get_monthly_report(self, year: int = None, month: int = None) -> dict:
        now = datetime.now()
        year = year or now.year
        month = month or now.month

        sales = fetch_one(
            """
            SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
            FROM sales
            WHERE status = 'completed'
              AND YEAR(created_at) = %s AND MONTH(created_at) = %s
            """,
            (year, month),
        )
        expenses = fetch_one(
            """
            SELECT COALESCE(SUM(amount), 0) AS total
            FROM expenses
            WHERE YEAR(created_at) = %s AND MONTH(created_at) = %s
            """,
            (year, month),
        )
        top_products = fetch_all(
            """
            SELECT p.name, SUM(si.quantity) AS qty,
                   SUM(si.quantity * si.unit_price) AS revenue
            FROM sale_items si
            JOIN products p ON p.id = si.product_id
            JOIN sales s ON s.id = si.sale_id AND s.status = 'completed'
            WHERE YEAR(s.created_at) = %s AND MONTH(s.created_at) = %s
            GROUP BY p.id, p.name
            ORDER BY revenue DESC
            LIMIT 5
            """,
            (year, month),
        )

        revenue = float(sales["revenue"])
        exp = float(expenses["total"])

        return {
            "period": f"{year}-{month:02d}",
            "summary": {
                "total_orders": int(sales["orders"]),
                "total_revenue": round(revenue, 2),
                "total_expenses": round(exp, 2),
                "profit": round(revenue - exp, 2),
                "profit_margin": round(((revenue - exp) / max(revenue, 1)) * 100, 1),
            },
            "top_products": top_products,
        }

    def get_summary(self) -> dict:
        kpi = self.get_kpi()
        top = self.get_top_products(5)
        return {"kpi": kpi, "top_products": top}


analytics_service = AnalyticsService()

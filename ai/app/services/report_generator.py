from app.database import fetch_all, fetch_one
from datetime import datetime, timedelta


class ReportGenerator:
    def generate_sales_report(self, days: int = 30) -> dict:
        since = (datetime.now() - timedelta(days=days)).date()

        daily = fetch_all(
            """
            SELECT DATE(created_at) AS date, SUM(total) AS revenue, COUNT(*) AS orders
            FROM sales
            WHERE status = 'completed' AND DATE(created_at) >= %s
            GROUP BY date ORDER BY date
            """,
            (str(since),),
        )
        totals = fetch_one(
            """
            SELECT COALESCE(SUM(total), 0) AS total_revenue, COUNT(*) AS total_orders
            FROM sales WHERE status = 'completed' AND DATE(created_at) >= %s
            """,
            (str(since),),
        )

        avg_daily = float(totals["total_revenue"]) / max(days, 1)

        return {
            "report_type": "sales",
            "period": f"Last {days} days",
            "summary": {
                "total_revenue": round(float(totals["total_revenue"]), 2),
                "total_orders": int(totals["total_orders"]),
                "avg_daily_revenue": round(avg_daily, 2),
            },
            "daily_breakdown": daily,
        }

    def generate_inventory_report(self) -> dict:
        items = fetch_all(
            """
            SELECT p.name, p.sku, i.quantity, i.reorder_level,
                   CASE WHEN i.quantity <= i.reorder_level THEN 'LOW' ELSE 'OK' END AS status
            FROM inventory i
            JOIN products p ON p.id = i.product_id
            ORDER BY i.quantity ASC
            """
        )
        low = [i for i in items if i["status"] == "LOW"]
        healthy = [i for i in items if i["status"] == "OK"]

        return {
            "report_type": "inventory",
            "summary": {
                "total_items": len(items),
                "low_stock_count": len(low),
                "healthy_count": len(healthy),
            },
            "low_stock_items": low,
            "healthy_items": healthy,
        }

    def generate_profit_loss(self, months: int = 6) -> dict:
        rows = fetch_all(
            """
            SELECT DATE_FORMAT(s.created_at, '%%Y-%%m') AS month,
                   COALESCE(SUM(s.total), 0) AS revenue
            FROM sales s
            WHERE s.status = 'completed'
              AND s.created_at >= DATE_SUB(NOW(), INTERVAL %s MONTH)
            GROUP BY month ORDER BY month
            """,
            (months,),
        )
        exp_rows = fetch_all(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS month,
                   COALESCE(SUM(amount), 0) AS expenses
            FROM expenses
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL %s MONTH)
            GROUP BY month ORDER BY month
            """,
            (months,),
        )

        rev_map = {r["month"]: float(r["revenue"]) for r in rows}
        exp_map = {r["month"]: float(r["expenses"]) for r in exp_rows}
        all_months = sorted(set(list(rev_map.keys()) + list(exp_map.keys())))

        monthly = []
        for m in all_months:
            rev = rev_map.get(m, 0)
            exp = exp_map.get(m, 0)
            monthly.append({
                "month": m,
                "revenue": round(rev, 2),
                "expenses": round(exp, 2),
                "profit": round(rev - exp, 2),
            })

        total_rev = sum(m["revenue"] for m in monthly)
        total_exp = sum(m["expenses"] for m in monthly)

        return {
            "report_type": "profit_loss",
            "summary": {
                "total_revenue": round(total_rev, 2),
                "total_expenses": round(total_exp, 2),
                "net_profit": round(total_rev - total_exp, 2),
            },
            "monthly": monthly,
        }

    def generate_expenses_report(self, months: int = 6) -> dict:
        rows = fetch_all(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS month,
                   category, SUM(amount) AS total
            FROM expenses
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL %s MONTH)
            GROUP BY month, category ORDER BY month, total DESC
            """,
            (months,),
        )
        by_month = {}
        for r in rows:
            m = r["month"]
            if m not in by_month:
                by_month[m] = []
            by_month[m].append({"category": r["category"], "total": round(float(r["total"]), 2)})

        total = fetch_one(
            """
            SELECT COALESCE(SUM(amount), 0) AS total
            FROM expenses WHERE created_at >= DATE_SUB(NOW(), INTERVAL %s MONTH)
            """,
            (months,),
        )

        return {
            "report_type": "expenses",
            "total_expenses": round(float(total["total"]), 2),
            "by_month": by_month,
        }


report_generator = ReportGenerator()

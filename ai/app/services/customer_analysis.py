import numpy as np
from app.database import fetch_all, fetch_one


class CustomerAnalysisService:
    def analyze_from_db(self) -> dict:
        rows = fetch_all(
            """
            SELECT c.id, c.name, c.email,
                   COUNT(s.id) AS order_count,
                   COALESCE(SUM(s.total), 0) AS total_spent,
                   MAX(s.created_at) AS last_order_date
            FROM customers c
            LEFT JOIN sales s ON s.customer_id = c.id AND s.status = 'completed'
            GROUP BY c.id, c.name, c.email
            """
        )
        if not rows:
            return {"segments": [], "insights": ["No customer data available."]}

        customers = []
        for r in rows:
            spent = float(r["total_spent"])
            orders = int(r["order_count"])
            segment = self._segment(spent, orders)
            customers.append({
                "id": r["id"],
                "name": r["name"],
                "email": r["email"],
                "total_spent": spent,
                "order_count": orders,
                "last_order_date": str(r["last_order_date"]) if r["last_order_date"] else None,
                "segment": segment,
            })

        customers.sort(key=lambda x: x["total_spent"], reverse=True)

        segment_counts = {}
        for c in customers:
            seg = c["segment"]
            segment_counts[seg] = segment_counts.get(seg, 0) + 1

        total_revenue = sum(c["total_spent"] for c in customers)
        avg_order = total_revenue / max(sum(c["order_count"] for c in customers), 1)

        insights = self._generate_insights(customers, segment_counts, total_revenue, avg_order)

        return {
            "summary": {
                "total_customers": len(customers),
                "total_revenue": round(total_revenue, 2),
                "avg_order_value": round(avg_order, 2),
                "segment_distribution": segment_counts,
            },
            "customers": customers[:50],
            "insights": insights,
        }

    def analyze_from_data(self, customers: list[dict]) -> dict:
        for c in customers:
            spent = c.get("total_spent", 0)
            orders = c.get("order_count", 0)
            c["segment"] = self._segment(spent, orders)

        segment_counts = {}
        for c in customers:
            seg = c["segment"]
            segment_counts[seg] = segment_counts.get(seg, 0) + 1

        return {"customers": customers, "segment_distribution": segment_counts}

    def _segment(self, spent: float, orders: int) -> str:
        if spent > 1500 and orders > 10:
            return "VIP"
        if spent > 500 or orders > 5:
            return "Loyal"
        if orders > 0:
            return "Active"
        return "At Risk"

    def _generate_insights(
        self, customers: list, segment_counts: dict, total_revenue: float, avg_order: float
    ) -> list[str]:
        insights = []
        vip = segment_counts.get("VIP", 0)
        at_risk = segment_counts.get("At Risk", 0)

        if vip > 0:
            vip_pct = round(vip / len(customers) * 100, 1)
            vip_revenue = sum(c["total_spent"] for c in customers if c["segment"] == "VIP")
            vip_rev_pct = round(vip_revenue / max(total_revenue, 1) * 100, 1)
            insights.append(
                f"VIP customers ({vip} people, {vip_pct}%) contribute {vip_rev_pct}% of total revenue."
            )

        if at_risk > 0:
            insights.append(
                f"{at_risk} customer(s) are at risk of churning. Consider re-engagement campaigns."
            )

        if avg_order > 0:
            insights.append(f"Average order value is ${avg_order:,.2f}.")

        top = customers[0] if customers else None
        if top and top["segment"] == "VIP":
            insights.append(
                f"Top customer: {top['name']} with ${top['total_spent']:,.2f} in total spend."
            )

        return insights


customer_analysis_service = CustomerAnalysisService()

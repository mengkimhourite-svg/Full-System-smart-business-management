from datetime import datetime, timedelta
from app.database import fetch_all, fetch_one

# ---------------------------------------------------------------------------
# Intent detection
# ---------------------------------------------------------------------------

INTENT_KEYWORDS = {
    "today_sales": ["today", "today's sales", "today sale", "sales today", "daily sales", "daily revenue",
                     "today revenue", "today's revenue", "how are sales", "sales performance",
                     "ថ្ងៃនេះ", "ការលក់ថ្ងៃនេះ", "ចំណូលថ្ងៃនេះ"],
    "low_stock": ["low stock", "low in stock", "reorder", "running out", "stock level", "below reorder",
                   "out of stock", "out_of_stock", "need restock", "restock", "stock alert",
                   "ទំនិញតិច", "ស្តុកទាប", "ត្រូវបញ្ជាទិញ", "អស់ស្តុក"],
    "top_customers": ["top customer", "best customer", "top buyer", "highest spending", "vip customer",
                       "loyal customer", "who are my top", "who buy", "best buyer", "top spenders",
                       "អតិថិជនកំពូល", "អតិថិជនល្អបំផុត"],
    "kpi_report": ["kpi", "key performance", "weekly report", "monthly report", "summary report",
                    "business report", "generate report", "generate kpi", "generate weekly",
                    "business performance", "performance report",
                    "របាយការណ៍", "របាយការណ៍ប្រចាំសប្តាហ៍", "របាយការណ៍ប្រចាំខែ"],
    "revenue_summary": ["revenue", "total revenue", "revenue summary", "how much", "sales total",
                         "total sales", "how much did i make", "income", "how much money",
                         "earnings", "profit", "how much revenue",
                         "ចំណូល", "សរុបចំណូល", "ប្រាក់ចំណូល"],
    "sales_forecast": ["predict", "forecast", "next month", "future sales", "project", "projection",
                        "trend", "what will sales", "expected sales", "sales prediction",
                        "ព្យាករណ៍", "ការព្យាករណ៍ការលក់"],
    "inventory_status": ["inventory", "stock", "products", "product list", "all products",
                          "what do i have", "stock status", "inventory status", "what's in stock",
                          "how many products", "product count",
                          "ស្តុក", "ផលិតផល", "ឃ្លាំង"],
    "top_products": ["top product", "best selling", "most sold", "popular product", "best product",
                      "top selling", "top item", "what sells", "best items", "most popular",
                      "ផលិតផលកំពូល", "ផលិតផលលក់ដាច់បំផុត"],
    "customer_analysis": ["customer analysis", "customer insight", "customer segment", "customer data",
                           "about my customer", "customer behavior", "customer profile",
                           "ការវិភាគអតិថិជន"],
    "recommendations": ["recommend", "suggestion", "advice", "what should i", "improve", "optimize",
                         "business recommendation", "how to improve", "tips", "what can i do better",
                         "អនុសាសន៍", "យោបល់"],
    "greeting": ["hi", "hello", "hey", "good morning", "good afternoon", "good evening",
                  "how are you", "what can you do", "help", "who are you", "what are you",
                  "សួស្តី", "ជំរាបសួរ"],
    "expenses": ["expense", "spending", "cost", "how much spent", "expense report", "expense summary",
                  "money spent", "operating cost",
                  "ចំណាយ", "របាយការណ៍ចំណាយ"],
    "purchase_summary": ["purchase", "purchased", "procurement", "supplier order", "buy stock",
                          "purchases", "buying",
                          "ការទិញ", "បញ្ជាទិញ"],
}


def detect_intent(message: str) -> str:
    text = message.lower().strip()
    for intent, keywords in INTENT_KEYWORDS.items():
        for kw in keywords:
            if kw in text:
                return intent
    return "general"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _safe_float(val, default=0.0):
    try:
        return float(val) if val is not None else default
    except (ValueError, TypeError):
        return default


def _safe_int(val, default=0):
    try:
        return int(val) if val is not None else default
    except (ValueError, TypeError):
        return default


# ---------------------------------------------------------------------------
# Data fetchers – each returns a formatted string
# ---------------------------------------------------------------------------

def _today_sales() -> str:
    today = datetime.now().date()
    row = fetch_one(
        """
        SELECT COUNT(*) AS order_count, COALESCE(SUM(total), 0) AS revenue
        FROM sales
        WHERE status = 'completed' AND DATE(created_at) = %s
        """,
        (str(today),),
    )
    if not row:
        return "**Today's Sales**\n\nUnable to fetch sales data. Please try again."

    orders = _safe_int(row.get("order_count"))
    revenue = _safe_float(row.get("revenue"))

    top = fetch_all(
        """
        SELECT p.name, SUM(si.quantity) AS qty, SUM(si.total) AS line_total
        FROM sale_items si
        JOIN products p ON p.id = si.product_id
        JOIN sales s ON s.id = si.sale_id AND s.status = 'completed'
        WHERE DATE(s.created_at) = %s
        GROUP BY p.id, p.name
        ORDER BY line_total DESC
        LIMIT 5
        """,
        (str(today),),
    )

    lines = [f"**Today's Sales ({today})**\n"]
    lines.append(f"- **Total Revenue:** ${revenue:,.2f}")
    lines.append(f"- **Orders:** {orders}")

    if top:
        lines.append("\n**Top products today:**")
        for i, t in enumerate(top, 1):
            lines.append(f"{i}. {t['name']} — {_safe_int(t['qty'])} sold (${_safe_float(t['line_total']):,.2f})")
    else:
        lines.append("\nNo completed sales yet today.")

    return "\n".join(lines)


def _low_stock() -> str:
    rows = fetch_all(
        """
        SELECT p.name, p.sku, i.quantity, i.reorder_level
        FROM inventory i
        JOIN products p ON p.id = i.product_id
        WHERE i.quantity <= i.reorder_level
        ORDER BY (i.quantity - i.reorder_level) ASC
        LIMIT 15
        """
    )
    lines = ["**Low Stock Products**\n"]
    if not rows:
        lines.append("All products are above reorder level.")
    else:
        lines.append(f"{len(rows)} product(s) below or at reorder level:\n")
        for r in rows:
            qty = _safe_int(r.get("quantity"))
            reorder = _safe_int(r.get("reorder_level"))
            status = "OUT" if qty == 0 else f"{qty} left"
            lines.append(f"- **{r['name']}** ({r.get('sku', 'N/A')}) — {status} (reorder at {reorder})")
    return "\n".join(lines)


def _top_customers() -> str:
    rows = fetch_all(
        """
        SELECT c.name, SUM(s.total) AS total_spent, COUNT(*) AS order_count
        FROM sales s
        JOIN customers c ON c.id = s.customer_id
        WHERE s.status = 'completed'
        GROUP BY c.id, c.name
        ORDER BY total_spent DESC
        LIMIT 10
        """
    )
    lines = ["**Top Customers by Revenue**\n"]
    if not rows:
        lines.append("No customer sales data available.")
    else:
        for i, r in enumerate(rows, 1):
            lines.append(f"{i}. **{r['name']}** — ${_safe_float(r['total_spent']):,.2f} ({_safe_int(r['order_count'])} orders)")
    return "\n".join(lines)


def _kpi_report() -> str:
    today = datetime.now().date()
    thirty_ago = today - timedelta(days=30)
    sixty_ago = today - timedelta(days=60)

    current = fetch_one(
        """
        SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
        FROM sales WHERE status = 'completed' AND DATE(created_at) >= %s
        """,
        (str(thirty_ago),),
    )
    previous = fetch_one(
        """
        SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
        FROM sales WHERE status = 'completed'
          AND DATE(created_at) >= %s AND DATE(created_at) < %s
        """,
        (str(sixty_ago), str(thirty_ago)),
    )
    new_cust = fetch_one(
        "SELECT COUNT(*) AS cnt FROM customers WHERE created_at >= %s",
        (str(thirty_ago),),
    )
    low_stock = fetch_one(
        "SELECT COUNT(*) AS cnt FROM inventory WHERE quantity <= reorder_level"
    )

    if not current:
        return "**Monthly KPI Report (Last 30 Days)**\n\nUnable to fetch sales data."

    cur_rev = _safe_float(current.get("revenue"))
    prev_rev = _safe_float(previous.get("revenue")) if previous else 0
    cur_orders = _safe_int(current.get("orders"))
    prev_orders = _safe_int(previous.get("orders")) if previous else 0
    rev_change = ((cur_rev - prev_rev) / max(prev_rev, 1)) * 100
    ord_change = ((cur_orders - prev_orders) / max(prev_orders, 1)) * 100

    lines = [
        "**Monthly KPI Report (Last 30 Days)**\n",
        f"- **Revenue:** ${cur_rev:,.2f} ({'+' if rev_change >= 0 else ''}{rev_change:.1f}% vs prev)",
        f"- **Orders:** {cur_orders} ({'+' if ord_change >= 0 else ''}{ord_change:.1f}% vs prev)",
        f"- **New Customers:** {_safe_int(new_cust.get('cnt')) if new_cust else 0}",
        f"- **Low Stock Items:** {_safe_int(low_stock.get('cnt')) if low_stock else 0}",
    ]
    return "\n".join(lines)


def _revenue_summary() -> str:
    today = datetime.now().date()
    thirty_ago = today - timedelta(days=30)
    seven_ago = today - timedelta(days=7)

    mtd = fetch_one(
        "SELECT COALESCE(SUM(total), 0) AS rev FROM sales WHERE status = 'completed' AND DATE(created_at) >= %s",
        (str(thirty_ago),),
    )
    wtd = fetch_one(
        "SELECT COALESCE(SUM(total), 0) AS rev FROM sales WHERE status = 'completed' AND DATE(created_at) >= %s",
        (str(seven_ago),),
    )
    today_rev = fetch_one(
        "SELECT COALESCE(SUM(total), 0) AS rev FROM sales WHERE status = 'completed' AND DATE(created_at) = %s",
        (str(today),),
    )

    lines = [
        "**Revenue Summary**\n",
        f"- **Today:** ${_safe_float(today_rev.get('rev') if today_rev else 0):,.2f}",
        f"- **Last 7 Days:** ${_safe_float(wtd.get('rev') if wtd else 0):,.2f}",
        f"- **Last 30 Days:** ${_safe_float(mtd.get('rev') if mtd else 0):,.2f}",
    ]
    return "\n".join(lines)


def _inventory_status() -> str:
    total = fetch_one("SELECT COUNT(*) AS cnt, COALESCE(SUM(quantity), 0) AS qty FROM inventory")
    low = fetch_one("SELECT COUNT(*) AS cnt FROM inventory WHERE quantity <= reorder_level")
    out = fetch_one("SELECT COUNT(*) AS cnt FROM inventory WHERE quantity = 0")

    if not total:
        return "**Inventory Status**\n\nUnable to fetch inventory data."

    lines = [
        "**Inventory Status**\n",
        f"- **Total Products:** {_safe_int(total.get('cnt'))}",
        f"- **Total Units in Stock:** {_safe_int(total.get('qty'))}",
        f"- **Low Stock Items:** {_safe_int(low.get('cnt')) if low else 0}",
        f"- **Out of Stock:** {_safe_int(out.get('cnt')) if out else 0}",
    ]
    return "\n".join(lines)


def _top_products() -> str:
    rows = fetch_all(
        """
        SELECT p.name, SUM(si.quantity) AS total_sold, SUM(si.total) AS total_revenue
        FROM sale_items si
        JOIN products p ON p.id = si.product_id
        JOIN sales s ON s.id = si.sale_id AND s.status = 'completed'
        WHERE s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY p.id, p.name
        ORDER BY total_revenue DESC
        LIMIT 10
        """
    )
    lines = ["**Top Products (Last 30 Days)**\n"]
    if not rows:
        lines.append("No sales data available.")
    else:
        for i, r in enumerate(rows, 1):
            lines.append(f"{i}. **{r['name']}** — {_safe_int(r['total_sold'])} sold (${_safe_float(r['total_revenue']):,.2f})")
    return "\n".join(lines)


def _recommendations() -> str:
    low = fetch_all(
        """
        SELECT p.name, i.quantity, i.reorder_level
        FROM inventory i
        JOIN products p ON p.id = i.product_id
        WHERE i.quantity <= i.reorder_level
        ORDER BY i.quantity ASC
        LIMIT 5
        """
    )
    top = fetch_all(
        """
        SELECT p.name, SUM(si.quantity) AS qty
        FROM sale_items si
        JOIN products p ON p.id = si.product_id
        JOIN sales s ON s.id = si.sale_id AND s.status = 'completed'
        WHERE s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY p.id, p.name
        ORDER BY qty DESC
        LIMIT 3
        """
    )
    inactive = fetch_one(
        """
        SELECT COUNT(*) AS cnt FROM customers c
        WHERE NOT EXISTS (
            SELECT 1 FROM sales s WHERE s.customer_id = c.id
            AND s.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
        )
        """
    )

    lines = ["**Business Recommendations**\n"]

    if low:
        lines.append("**Restock urgently:**")
        for r in low:
            lines.append(f"- {r['name']} — only {_safe_int(r['quantity'])} left (reorder at {_safe_int(r['reorder_level'])})")
        lines.append("")

    if top:
        lines.append("**Promote best sellers:**")
        for r in top:
            lines.append(f"- {r['name']} — {_safe_int(r['qty'])} sold last month")
        lines.append("")

    inactive_cnt = _safe_int(inactive.get("cnt")) if inactive else 0
    if inactive_cnt > 0:
        lines.append(f"- **Re-engage {inactive_cnt} inactive customer(s)** who haven't purchased in 90 days.")

    if not low and not top and inactive_cnt == 0:
        lines.append("Your business is running smoothly. Keep up the good work!")

    return "\n".join(lines)


def _expenses() -> str:
    today = datetime.now().date()
    thirty_ago = today - timedelta(days=30)

    total = fetch_one(
        "SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE expense_date >= %s",
        (str(thirty_ago),),
    )
    by_cat = fetch_all(
        """
        SELECT category, SUM(amount) AS total
        FROM expenses WHERE expense_date >= %s
        GROUP BY category ORDER BY total DESC LIMIT 5
        """,
        (str(thirty_ago),),
    )

    lines = [
        "**Expense Summary (Last 30 Days)**\n",
        f"- **Total Expenses:** ${_safe_float(total.get('total') if total else 0):,.2f}\n",
    ]
    if by_cat:
        lines.append("**By Category:**")
        for r in by_cat:
            lines.append(f"- {r['category']}: ${_safe_float(r['total']):,.2f}")
    return "\n".join(lines)


def _purchase_summary() -> str:
    today = datetime.now().date()
    thirty_ago = today - timedelta(days=30)

    total = fetch_one(
        """
        SELECT COUNT(*) AS cnt, COALESCE(SUM(total), 0) AS total
        FROM purchases WHERE created_at >= %s AND status != 'cancelled'
        """,
        (str(thirty_ago),),
    )
    pending = fetch_one(
        "SELECT COUNT(*) AS cnt FROM purchases WHERE status = 'pending'"
    )

    if not total:
        return "**Purchase Summary (Last 30 Days)**\n\nUnable to fetch purchase data."

    lines = [
        "**Purchase Summary (Last 30 Days)**\n",
        f"- **Total Purchases:** {_safe_int(total.get('cnt'))}",
        f"- **Total Spent:** ${_safe_float(total.get('total')):,.2f}",
        f"- **Pending Orders:** {_safe_int(pending.get('cnt')) if pending else 0}",
    ]
    return "\n".join(lines)


def _greeting() -> str:
    today = datetime.now().date()
    row = fetch_one(
        "SELECT COUNT(*) AS cnt FROM sales WHERE status = 'completed' AND DATE(created_at) = %s",
        (str(today),),
    )
    order_count = _safe_int(row.get("cnt")) if row else 0

    return (
        f"Hello! I'm your AI Business Assistant. "
        f"You have **{order_count}** completed order(s) today.\n\n"
        "I can help you with:\n"
        "- **Sales** — today's sales, revenue summary\n"
        "- **Inventory** — low stock, stock status\n"
        "- **Customers** — top customers, customer analysis\n"
        "- **Reports** — KPI reports, expenses, purchases\n"
        "- **Predictions** — sales forecast\n"
        "- **Recommendations** — business improvement tips\n\n"
        "Just ask me anything about your business!\n\n"
        "---\n"
        f"សួស្តី! ខ្ញុំជា AI ជំនួយការអាជីវកម្មរបស់អ្នក។ "
        f"ថ្ងៃនេះអ្នកមាន **{order_count}** ការបញ្ជាទិញ។\n"
        "សួរអ្នកអំពីការលក់ ស្តុក អតិថិជន ឬរបាយការណ៍បាន។"
    )


def _general_reply(message: str) -> str:
    rows = fetch_one("SELECT COUNT(*) AS cnt FROM sales WHERE status = 'completed'")
    total_sales = _safe_int(rows.get("cnt")) if rows else 0
    return (
        f"I can help you analyze your business data. Here are some things you can ask:\n\n"
        "- \"Show today's sales\"\n"
        "- \"Which products are low in stock?\"\n"
        "- \"Who are my top customers?\"\n"
        "- \"Generate weekly KPI report\"\n"
        "- \"Show revenue summary\"\n"
        "- \"What should I restock?\"\n\n"
        f"Your database currently has **{total_sales}** completed sales."
    )


# ---------------------------------------------------------------------------
# Main chatbot service
# ---------------------------------------------------------------------------

class ChatbotService:
    def chat(self, message: str, history: list[dict] = None) -> str:
        intent = detect_intent(message)

        dispatch = {
            "today_sales": _today_sales,
            "low_stock": _low_stock,
            "top_customers": _top_customers,
            "kpi_report": _kpi_report,
            "revenue_summary": _revenue_summary,
            "inventory_status": _inventory_status,
            "top_products": _top_products,
            "recommendations": _recommendations,
            "expenses": _expenses,
            "purchase_summary": _purchase_summary,
            "greeting": _greeting,
        }

        handler = dispatch.get(intent)
        if handler:
            try:
                return handler()
            except Exception as e:
                return f"I retrieved your request but encountered an error fetching data: {str(e)}\nPlease try again or ask a different question."

        # For forecast / customer analysis / general — try to be helpful
        if intent == "sales_forecast":
            return _revenue_summary() + "\n\n*For detailed ML-powered forecasts, check the Sales Forecast page.*"
        if intent == "customer_analysis":
            return _top_customers() + "\n\n*For full customer segmentation, check the Customer Insights page.*"

        try:
            return _general_reply(message)
        except Exception as e:
            return f"I'm your AI Business Assistant. I can help with sales, inventory, customers, and reports. Error: {str(e)}"


chatbot_service = ChatbotService()

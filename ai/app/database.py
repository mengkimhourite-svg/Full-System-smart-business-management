import pymysql
import logging
from app.config import settings

logger = logging.getLogger(__name__)


def get_connection():
    return pymysql.connect(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        database=settings.db_name,
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True,
    )


def fetch_all(query: str, params=None):
    conn = get_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(query, params)
            return cursor.fetchall()
    except Exception as e:
        logger.error(f"DB query error: {e}\nQuery: {query}\nParams: {params}")
        return []
    finally:
        conn.close()


def fetch_one(query: str, params=None):
    conn = get_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(query, params)
            return cursor.fetchone()
    except Exception as e:
        logger.error(f"DB query error: {e}\nQuery: {query}\nParams: {params}")
        return None
    finally:
        conn.close()

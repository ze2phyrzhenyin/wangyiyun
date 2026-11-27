from datetime import datetime
from zoneinfo import ZoneInfo

LOCAL_TZ = ZoneInfo("Asia/Shanghai")


def ms_timestamp_to_text(value: int | None) -> str:
    if not value:
        return "-"
    return datetime.fromtimestamp(value / 1000, tz=LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S")


def now_compact() -> str:
    return datetime.now(tz=LOCAL_TZ).strftime("%Y%m%d_%H%M%S")

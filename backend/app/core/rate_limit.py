import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

_buckets: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def reset_rate_limits() -> None:
    _buckets.clear()


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def rate_limit(scope: str, limit: int = 10, window: int = 60):
    def check(request: Request) -> None:
        now = time.monotonic()
        key = (scope, _client_ip(request))
        bucket = _buckets[key]
        cutoff = now - window
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if not bucket:
            _buckets.pop(key, None)
            bucket = _buckets[key]
        if len(bucket) >= limit:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "Too many attempts. Please wait a minute and try again.",
            )
        bucket.append(now)

    return check

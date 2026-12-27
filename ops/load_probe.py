#!/usr/bin/env python3
"""Synthetic, read-only load probe for the public intake/status path."""
import argparse
import concurrent.futures
import json
import time
import urllib.request


def one(base: str) -> tuple[int, float]:
    body = json.dumps({"name": "Load Test Client", "email": "load@example.test", "website": "https://example.com", "plan": "public_scan", "lang": "en"}).encode()
    req = urllib.request.Request(base.rstrip('/') + '/adtech/public/intake', data=body, headers={'Content-Type': 'application/json'})
    started = time.perf_counter()
    with urllib.request.urlopen(req, timeout=30) as response:
        response.read()
        return response.status, time.perf_counter() - started


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('base_url')
    parser.add_argument('--requests', type=int, default=20)
    parser.add_argument('--concurrency', type=int, default=5)
    args = parser.parse_args()
    started = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        results = list(pool.map(lambda _: one(args.base_url), range(args.requests)))
    durations = sorted(item[1] for item in results)
    print(json.dumps({"requests": args.requests, "concurrency": args.concurrency, "statuses": {str(code): sum(1 for c, _ in results if c == code) for code, _ in results}, "p50_seconds": durations[len(durations)//2], "total_seconds": time.perf_counter() - started}))


if __name__ == '__main__':
    main()

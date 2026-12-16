"""Small loopback-only JSON API for the local Python AI engine."""

from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from .engine import analyze_subject, answer_question, classify_comments


class Handler(BaseHTTPRequestHandler):
    server_version = "EpuLocalAI/1.0"
    MAX_BODY = 5 * 1024 * 1024

    def do_POST(self) -> None:
        routes = {
            "/api/ai/analyze-subject": analyze_subject,
            "/api/ai/answer": answer_question,
            "/api/ai/classify-comments": self._classify,
        }
        handler = routes.get(self.path)
        if handler is None:
            self._send(404, {"error": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > self.MAX_BODY:
                self._send(413, {"error": "Request body must be between 1 byte and 5 MiB"})
                return
            payload: Any = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                self._send(400, {"error": "JSON body must be an object"})
                return
            result = handler(payload)
            self._send(200, result)
        except (json.JSONDecodeError, UnicodeDecodeError, KeyError, TypeError, ValueError) as error:
            self._send(400, {"error": str(error)})

    @staticmethod
    def _classify(payload: dict[str, Any]) -> dict[str, Any]:
        comments = payload.get("comments")
        if not isinstance(comments, list) or not all(isinstance(item, dict) for item in comments):
            raise ValueError("'comments' must be an array of objects")
        return {"comments": classify_comments(comments)}

    def do_GET(self) -> None:
        if self.path == "/api/ai/health":
            self._send(200, {"status": "ok", "engine": "python-local"})
            return
        self._send(404, {"error": "Not found"})

    def _send(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:
        print(f"[local-ai] {self.address_string()} {format % args}")


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    print("Local Python AI listening on http://127.0.0.1:8765 (loopback only)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping local Python AI.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

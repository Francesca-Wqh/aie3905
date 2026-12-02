"""Serve the artwork and a same-origin gateway to a local Ollama instance."""

import argparse
import functools
import json
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parent
MODEL = "deepseek-r1:8b"
OLLAMA = "http://127.0.0.1:11434/api/generate"
LOCAL_HTTP = build_opener(ProxyHandler({}))
MAX_BYTES = 4096
MAX_OPERATIONS = 3
MOUNTAIN_ONLY = re.compile(
    r"(?:(?:请|能不能|可以|帮我|我想|在|往|靠|画面|左边|左侧|右边|右侧|中间|中央)\s*)*"
    r"(?:画|绘制|生成|加|添|做|弄|放|来)\s*"
    r"(?:一|两|二|三|几)?(?:座|个|片|道)?\s*(?:大|小|高|矮)?(?:山脉|山峰|山丘|山)"
    r"(?:\s*(?:吧|吗|一下))?[。！!？?]*"
)
FIELDS = {
    "action": ["add", "remove"],
    "kind": ["leaf", "flower", "branch", "any"],
    "side": ["left", "center", "right", "any"],
    "habitat": ["ground", "mountain", "any"],
}
SCHEMA = {
    "type": "object",
    "required": ["operations"],
    "additionalProperties": False,
    "properties": {
        "operations": {
            "type": "array",
            "maxItems": MAX_OPERATIONS,
            "items": {
                "type": "object",
                "required": list(FIELDS),
                "additionalProperties": False,
                "properties": {key: {"type": "string", "enum": values} for key, values in FIELDS.items()},
            },
        }
    },
}
INSTRUCTIONS = """你是互动山水画的构图助手。将参观者的描述转成最多三条有序操作，只输出 JSON。
action: add（添景、太空、希望有生气），remove（删减、太密或太挤）。
kind: leaf（树簇），flower（花簇），branch（山上的亭子），any（疏开时物种未指定）。宽泛的审美描述可选择一种合适的景物。
side: left（左），center（中），right（右），any（未指定）。方向基于当前屏幕。
habitat: ground（山脚、山下、水边、岸边、平地），mountain（山坡、山腰、山顶、山上），any（未指定）。提到前面的地形词时须填相应值。
省略画山、添加山峰、修改山形、桥、改色、天气和预留空位等不支持的操作。山是地形。「画个山」不是添亭子，也不表示要加树或花。只有「在山上放个亭子」之类的描述才同时包含山地位置和添亭操作。
省略「不要加树」一类禁止操作。无可执行的操作时返回 {"operations":[]}。
例：
左侧一点生气都没有 -> {"operations":[{"action":"add","kind":"leaf","side":"left","habitat":"any"}]}
中间水岸添树，右边山腰建亭 -> {"operations":[{"action":"add","kind":"leaf","side":"center","habitat":"ground"},{"action":"add","kind":"branch","side":"right","habitat":"mountain"}]}
右边山脚的花太多了 -> {"operations":[{"action":"remove","kind":"flower","side":"right","habitat":"ground"}]}
"""


def validate_plan(plan):
    if not isinstance(plan, dict) or set(plan) != {"operations"}:
        raise ValueError("Invalid scene plan")
    operations = plan["operations"]
    if not isinstance(operations, list) or len(operations) > MAX_OPERATIONS:
        raise ValueError("Invalid scene operation count")
    for operation in operations:
        if not isinstance(operation, dict) or set(operation) != set(FIELDS):
            raise ValueError("Invalid scene operation")
        if any(operation[key] not in values for key, values in FIELDS.items()):
            raise ValueError("Unrecognized scene operation value")
    return operations


def interpret(text, model):
    description = json.dumps(text, ensure_ascii=False).replace("<", "\\u003c")
    payload = {
        "model": model,
        # Prefill a closed reasoning block so R1 starts directly with the scene plan.
        "prompt": f"{INSTRUCTIONS}<｜User｜>{description}<｜Assistant｜><think>\n\n</think>\n\n",
        "raw": True,
        "stream": False,
        "format": SCHEMA,
        "options": {"temperature": 0, "num_ctx": 2048, "num_predict": 160},
        "keep_alive": "10m",
    }
    request = Request(OLLAMA, json.dumps(payload).encode(), {"Content-Type": "application/json"})
    with LOCAL_HTTP.open(request, timeout=65) as response:
        result = json.load(response)
    return validate_plan(json.loads(result["response"]))


class LocalArtHandler(SimpleHTTPRequestHandler):
    inference = threading.BoundedSemaphore(1)

    def __init__(self, *args, directory, model):
        self.model = model
        super().__init__(*args, directory=directory)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_POST(self):
        if urlsplit(self.path).path != "/api/scene-intent":
            return self.send_json(404, {"error": "not_found"})
        port = self.server.server_port
        allowed = {f"127.0.0.1:{port}", f"localhost:{port}"}
        origin = self.headers.get("Origin")
        if self.headers.get("Host") not in allowed or (origin and origin not in {f"http://{host}" for host in allowed}):
            return self.send_json(403, {"error": "local_only"})
        if self.headers.get_content_type() != "application/json":
            return self.send_json(415, {"error": "json_required"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BYTES:
                return self.send_json(413, {"error": "input_too_large"})
            payload = json.loads(self.rfile.read(length))
            text = payload.get("text") if isinstance(payload, dict) else None
            if not isinstance(text, str) or not 0 < len(text.strip()) <= 240:
                return self.send_json(400, {"error": "invalid_text"})
        except (ValueError, UnicodeError):
            return self.send_json(400, {"error": "invalid_json"})
        text = text.strip()
        if MOUNTAIN_ONLY.fullmatch(text):
            return self.send_json(200, {"operations": [], "reason": "manual_terrain"})
        if not self.inference.acquire(blocking=False):
            return self.send_json(503, {"error": "model_busy"})
        try:
            operations = interpret(text, self.model)
        except (URLError, TimeoutError):
            return self.send_json(503, {"error": "model_unavailable"})
        except (ValueError, KeyError, TypeError):
            return self.send_json(502, {"error": "invalid_model_response"})
        finally:
            self.inference.release()
        self.send_json(200, {"model": self.model, "operations": operations})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=4177)
    parser.add_argument("--model", default=MODEL, help="Ollama model tag (default: %(default)s)")
    args = parser.parse_args()
    handler = functools.partial(LocalArtHandler, directory=ROOT, model=args.model)
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Local preview: http://127.0.0.1:{args.port}/ ({args.model})", flush=True)
        server.serve_forever()

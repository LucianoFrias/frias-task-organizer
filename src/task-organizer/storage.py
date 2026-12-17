"""Persistencia local de tareas en JSON."""
import json
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parents[2] / "tasks.json"


def load_tasks():
    if not DATA_FILE.exists():
        return []
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, json.JSONDecodeError):
        return []


def save_tasks(tasks):
    DATA_FILE.write_text(json.dumps(tasks, ensure_ascii=False, indent=2), encoding="utf-8")

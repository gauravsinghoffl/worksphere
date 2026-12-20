
import csv
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable


def process_activity(records: Iterable[dict]) -> dict:
    """Stream task activity records into productivity metrics."""
    total = 0
    overdue = 0
    completed = 0
    by_user = {}
    by_status = {}

    for record in records:
        total += 1
        status = str(record.get("status", "unknown"))
        user = str(record.get("user_id", "unassigned"))

        by_status[status] = by_status.get(status, 0) + 1
        by_user[user] = by_user.get(user, 0) + 1

        if status == "completed":
            completed += 1

        due = record.get("due_date")
        if due and status != "completed":
            try:
                due_date = datetime.fromisoformat(
                    str(due).replace("Z", "+00:00")
                )
                if due_date.tzinfo is None:
                    due_date = due_date.replace(tzinfo=timezone.utc)
                if due_date < datetime.now(timezone.utc):
                    overdue += 1
            except ValueError:
                continue

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "overdue_tasks": overdue,
        "completion_rate": round(completed / total, 4) if total else 0,
        "tasks_by_user": by_user,
        "tasks_by_status": by_status,
    }


def read_jsonl(path: str):
    """Yield records without loading the complete file into memory."""
    with open(path, encoding="utf-8") as file:
        for line_number, line in enumerate(file, 1):
            if line.strip():
                try:
                    record = json.loads(line)
                    if not isinstance(record, dict):
                        raise ValueError("Expected a JSON object")
                    yield record
                except (json.JSONDecodeError, ValueError) as exc:
                    raise ValueError(
                        f"Invalid record on line {line_number}: {exc}"
                    ) from exc


def export_report(report: dict, output_path: str):
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")


def export_csv(report: dict, output_path: str):
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["metric", "value"])
        for key, value in report.items():
            writer.writerow([key, json.dumps(value)])

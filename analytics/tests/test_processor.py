
from worksphere_analytics.processor import process_activity


def test_productivity_metrics():
    records = [
        {"user_id": "u1", "status": "completed"},
        {"user_id": "u2", "status": "in_progress"},
    ]

    result = process_activity(records)

    assert result["total_tasks"] == 2
    assert result["completed_tasks"] == 1
    assert result["completion_rate"] == 0.5


def test_empty_records():
    result = process_activity([])

    assert result["total_tasks"] == 0
    assert result["completion_rate"] == 0

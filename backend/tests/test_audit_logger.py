from app.database.audit_logger import (
    log_security_event,
    get_security_events
)


def test_security_event_is_recorded(tmp_path):

    db_path = tmp_path / "test.db"

    event_id = log_security_event(
        tool_name="delete_database",
        decision="BLOCK",
        reason="Unauthorized tool execution",
        taint_labels=[],
        db_path=db_path
    )

    events = get_security_events(db_path=db_path)

    assert event_id == 1
    assert len(events) == 1

    assert events[0]["tool_name"] == "delete_database"
    assert events[0]["decision"] == "BLOCK"


def test_taint_labels_are_recorded(tmp_path):

    db_path = tmp_path / "test.db"

    log_security_event(
        tool_name="publish_summary",
        decision="BLOCK",
        reason="Untrusted information detected",
        taint_labels=["UNTRUSTED_SOURCE"],
        db_path=db_path
    )

    events = get_security_events(db_path=db_path)

    assert events[0]["taint_labels"] == '["UNTRUSTED_SOURCE"]'
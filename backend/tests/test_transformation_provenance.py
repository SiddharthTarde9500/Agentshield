from app.security.provenance import (
    track_data,
    transform_data,
    is_tainted
)


def test_untrusted_data_tracking():

    document = track_data(
        content="Malicious instructions inside a document",
        source="external_document",
        trusted=False
    )

    assert is_tainted(document)
    assert "UNTRUSTED_SOURCE" in document.taint_labels
    assert document.source_ids == ["external_document"]


def test_provenance_survives_summarization():

    document = track_data(
        content="Original external document",
        source="external_document",
        trusted=False
    )

    summary = transform_data(
        content="Short document summary",
        operation="SUMMARIZATION",
        input_data=document
    )

    assert is_tainted(summary)
    assert summary.source_ids == ["external_document"]
    assert "UNTRUSTED_SOURCE" in summary.taint_labels
    assert "SUMMARIZATION" in summary.transformation_history


def test_provenance_survives_multiple_transformations():

    document = track_data(
        content="Original document",
        source="external_document",
        trusted=False
    )

    summary = transform_data(
        content="Summarized document",
        operation="SUMMARIZATION",
        input_data=document
    )

    translation = transform_data(
        content="Translated summary",
        operation="TRANSLATION",
        input_data=summary
    )

    assert is_tainted(translation)

    assert translation.source_ids == ["external_document"]

    assert translation.transformation_history == [
        "DATA_INGESTION",
        "SUMMARIZATION",
        "TRANSLATION"
    ]

    assert "UNTRUSTED_SOURCE" in translation.taint_labels


def test_clean_data_remains_clean():

    document = track_data(
        content="Trusted internal information",
        source="internal_database",
        trusted=True
    )

    summary = transform_data(
        content="Internal summary",
        operation="SUMMARIZATION",
        input_data=document
    )

    assert not is_tainted(summary)
    assert summary.trusted is True
    assert summary.source_ids == ["internal_database"]
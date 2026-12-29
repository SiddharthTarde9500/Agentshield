# AgentShield - Semantic Transformation-Aware Provenance Engine

from dataclasses import dataclass, field
from typing import List

from app.security.semantic_analyzer import analyze_semantic_similarity


@dataclass
class TrackedData:

    content: str
    source: str
    trusted: bool

    taint_labels: List[str] = field(default_factory=list)

    # Original data sources
    source_ids: List[str] = field(default_factory=list)

    # History of transformations
    transformation_history: List[str] = field(default_factory=list)

    # Semantic relationship evidence
    semantic_provenance: List[dict] = field(default_factory=list)


def unique_items(items):
    """Preserve order while removing duplicates."""
    return list(dict.fromkeys(items))


def track_data(content, source, trusted=False):

    labels = []

    if not trusted:
        labels.append("UNTRUSTED_SOURCE")

    return TrackedData(
        content=content,
        source=source,
        trusted=trusted,
        taint_labels=labels,
        source_ids=[source],
        transformation_history=["DATA_INGESTION"],
        semantic_provenance=[]
    )


def transform_data(content, operation, input_data):
    """
    Transform data while preserving:
    - Original provenance
    - Taint labels
    - Transformation history
    - Semantic similarity evidence
    """

    if not isinstance(input_data, list):
        input_data = [input_data]

    combined_labels = []
    combined_sources = []
    combined_history = []
    combined_semantic_provenance = []

    for item in input_data:

        combined_labels.extend(item.taint_labels)
        combined_sources.extend(item.source_ids)
        combined_history.extend(item.transformation_history)

        # Preserve earlier semantic evidence
        combined_semantic_provenance.extend(
            item.semantic_provenance
        )

        # Compare input content with transformed content
        semantic_result = analyze_semantic_similarity(
            item.content,
            content
        )

        combined_semantic_provenance.append({
            "source_ids": item.source_ids,
            "operation": operation,
            **semantic_result
        })

    combined_labels = unique_items(combined_labels)
    combined_sources = unique_items(combined_sources)
    combined_history = unique_items(combined_history)

    combined_history.append(operation)

    return TrackedData(
        content=content,
        source="TRANSFORMED_DATA",
        trusted=not bool(combined_labels),
        taint_labels=combined_labels,
        source_ids=combined_sources,
        transformation_history=combined_history,
        semantic_provenance=combined_semantic_provenance
    )


def propagate_taint(data_items):

    combined_labels = []

    for item in data_items:
        combined_labels.extend(item.taint_labels)

    return unique_items(combined_labels)


def is_tainted(data):

    return len(data.taint_labels) > 0
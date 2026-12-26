# AgentShield - Provenance and Taint Tracking

from dataclasses import dataclass, field
from typing import List


@dataclass
class TrackedData:

    content: str
    source: str
    trusted: bool

    taint_labels: List[str] = field(default_factory=list)


def track_data(content, source, trusted=False):

    labels = []

    if not trusted:
        labels.append("UNTRUSTED_SOURCE")

    return TrackedData(
        content=content,
        source=source,
        trusted=trusted,
        taint_labels=labels
    )


def propagate_taint(data_items):

    combined_labels = []

    for item in data_items:

        combined_labels.extend(item.taint_labels)

    return list(set(combined_labels))


def is_tainted(data):

    return len(data.taint_labels) > 0
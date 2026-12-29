# AgentShield - PII Detection Engine

from presidio_analyzer import AnalyzerEngine

_analyzer = None


def get_analyzer():
    global _analyzer

    if _analyzer is None:
        print("[AgentShield] Initializing Presidio PII detector...")
        _analyzer = AnalyzerEngine()

    return _analyzer


def detect_pii(text: str, language: str = "en"):
    """
    Detect personally identifiable information in text.
    Returns detected entity types and their positions.
    """

    if not text or not isinstance(text, str):
        return {
            "pii_detected": False,
            "entities": [],
            "entity_types": []
        }

    analyzer = get_analyzer()

    results = analyzer.analyze(
        text=text,
        language=language
    )

    entities = []

    for result in results:
        entities.append({
            "entity_type": result.entity_type,
            "start": result.start,
            "end": result.end,
            "score": round(result.score, 3),
            "text": text[result.start:result.end]
        })

    entity_types = list(set(
        entity["entity_type"] for entity in entities
    ))

    return {
        "pii_detected": len(entities) > 0,
        "entities": entities,
        "entity_types": entity_types
    }
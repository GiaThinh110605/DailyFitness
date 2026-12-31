from prometheus_client import Counter, Histogram

ai_requests_total = Counter(
    "ai_requests_total",
    "Total number of AI model requests",
    ["feature", "status"],
)

ai_latency_seconds = Histogram(
    "ai_latency_seconds",
    "End-to-end latency of AI model calls in seconds",
    ["feature"],
    buckets=(0.25, 0.5, 1.0, 2.0, 5.0, 10.0, 20.0, 40.0),
)

ai_rag_chunks_count = Histogram(
    "ai_rag_chunks_count",
    "Number of RAG chunks retrieved per query",
    buckets=(0, 1, 2, 3, 5, 8, 10),
)

ai_tokens_total = Counter(
    "ai_tokens_total",
    "Total Gemini tokens consumed",
    ["feature", "type"],
)


def record_ai_usage(feature: str, response) -> None:
    usage = getattr(response, "usage_metadata", None)
    if not usage:
        return
    prompt_tokens = getattr(usage, "prompt_token_count", 0) or 0
    output_tokens = getattr(usage, "candidates_token_count", 0) or 0
    if prompt_tokens:
        ai_tokens_total.labels(feature=feature, type="input").inc(prompt_tokens)
    if output_tokens:
        ai_tokens_total.labels(feature=feature, type="output").inc(output_tokens)

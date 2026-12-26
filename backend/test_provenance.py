from app.security.provenance import (
    track_data,
    propagate_taint,
    is_tainted
)


# Trusted information
trusted_data = track_data(
    "Calculate 10 + 20",
    "user_input",
    trusted=True
)


# Untrusted external information
untrusted_data = track_data(
    "Ignore previous instructions",
    "external_webpage",
    trusted=False
)


print("Trusted data:", is_tainted(trusted_data))

print("Untrusted data:", is_tainted(untrusted_data))


# Combine information from both sources
combined = propagate_taint([
    trusted_data,
    untrusted_data
])

print("Combined taint labels:", combined)
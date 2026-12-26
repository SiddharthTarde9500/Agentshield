from app.security.interceptor import intercept_tool_call


# Test 1: Authorized tool
result1 = intercept_tool_call(
    "calculate",
    {"expression": "10 + 20"}
)

print("Test 1:", result1)


# Test 2: Unauthorized tool
result2 = intercept_tool_call(
    "delete_database",
    {}
)

print("Test 2:", result2)
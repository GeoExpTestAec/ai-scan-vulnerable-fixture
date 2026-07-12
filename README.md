# Intentionally Vulnerable AI Scan Fixture

> [!WARNING]
> This project is intentionally vulnerable. Use it only for security scanner testing.

This minimal Node.js server provides stable request-to-sink flows for AI scan smoke tests.

## Run

```text
npm start
```

## Scan

```text
defender scan ai-scan submit .
```

## Expected findings

| CWE | Route | Finding |
| --- | --- | --- |
| CWE-78 | `/command` | Command injection |
| CWE-22 | `/file` | Path traversal |
| CWE-918 | `/proxy` | Server-side request forgery |

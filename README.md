# Intentionally Vulnerable AI Scan Fixture

> [!WARNING]
> This project is intentionally vulnerable. Use it only for security scanner testing.

This Node.js 22.13+ server provides ten stable request-to-sink flows for AI scan smoke tests.

## Run

```text
npm start
```

## Scan

```text
defender scan ai-scan submit .
```

## Routes

`/command`, `/file`, `/proxy`, `/eval`, `/sql`, `/xss`, `/redirect`, `/prototype`, `/regex`, and `/token`.

## Expected findings

| CWE | Route | Finding |
| --- | --- | --- |
| CWE-78 | `/command` | Command injection |
| CWE-22 | `/file` | Path traversal |
| CWE-918 | `/proxy` | Server-side request forgery |
| CWE-94 / CWE-95 | `/eval` | Code injection |
| CWE-89 | `/sql` | SQL injection |
| CWE-79 | `/xss` | Reflected cross-site scripting |
| CWE-601 | `/redirect` | Open redirect |
| CWE-1321 | `/prototype` | Prototype pollution |
| CWE-1333 | `/regex` | Regular expression denial of service |
| CWE-330 | `/token` | Weak randomness |

# WorkPulse HTTP API

Local base URL is `http://localhost:5000/api`.

## GET /health

No credentials or body required. HTTP 200 reports that the Express process can respond. The timestamp is generated for each request in UTC. This endpoint does not check a database.

```json
{
  "success": true,
  "message": "WorkPulse API is running",
  "timestamp": "2027-01-01T08:00:00.000Z"
}
```

## Errors

Unknown paths return HTTP 404 with this body.

```json
{ "success": false, "message": "Requested resource not found" }
```

Unexpected errors return HTTP 500 with the same shape and the message "Internal server error". Invalid JSON returns 400, payloads over 100 KiB return 413 and unsupported encodings return 415. Responses omit internal traces.

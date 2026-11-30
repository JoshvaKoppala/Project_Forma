# Backend HTTP Endpoints

This page lists the application HTTP routes implemented in the repository. Direct service URLs are shown first. The gateway also exposes the explicit login route and discovery-based routes for services registered in Eureka.

## Base URLs

| Service | Direct base URL |
|---|---|
| API Gateway | `http://localhost:8080` |
| User Login | `http://localhost:8081` |
| AI Agent | `http://localhost:8082` |
| Utility | `http://localhost:8083` |

The gateway explicitly routes `/common/user/login/**` to User Login. Its discovery locator also generates routes using a service prefix, for example `/common-ai-agent/**` and `/common-utility/**`. For local troubleshooting, call a service directly if it is registered incorrectly or the gateway route is unavailable.

## User Login

### `GET /common/user/login/dashboard`

Returns the authenticated user's `preferred_username` claim as a string.

- **Service:** User Login
- **Expected authentication:** Keycloak bearer token
- **Success response:** Username as a string
- **Gateway URL:** `http://localhost:8080/common/user/login/dashboard`
- **Direct URL:** `http://localhost:8081/common/user/login/dashboard`

Example:

```sh
curl http://localhost:8081/common/user/login/dashboard \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Utility / file endpoints

### `POST /file/upload`

Uploads a file, associates it with the authenticated user's subject ID, stores it, and publishes a Kafka event for AI ingestion.

- **Service:** Utility
- **Content type:** `multipart/form-data`
- **Part:** `file` (required)
- **Expected authentication:** Keycloak bearer token; controller reads the JWT subject as the owner ID
- **Success response:** HTTP 200 JSON object:

```json
{
  "fileId": "generated-file-id",
  "fileName": "example.pdf"
}
```

- **Upload failure response:** HTTP 400 JSON object with an `error` field. The current service returns a generic message: `"File upload failed!"`.
- **Direct URL:** `http://localhost:8083/file/upload`
- **Gateway URL:** `http://localhost:8080/common-utility/file/upload` (discovery route)

Example:

```sh
curl -X POST http://localhost:8083/file/upload \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -F "file=@./example.pdf"
```

### `GET /file/fetch?fileId={fileId}`

Returns the stored file bytes with the file's content type and a `Content-Disposition` filename.

- **Service:** Utility
- **Query parameter:** `fileId` (required)
- **Success response:** HTTP 200 with the raw file bytes
- **Missing file:** The service throws `FileNotFoundException`; the repository does not define a dedicated error response mapping for it.
- **Direct URL:** `http://localhost:8083/file/fetch?fileId={fileId}`
- **Gateway URL:** `http://localhost:8080/common-utility/file/fetch?fileId={fileId}` (discovery route)

The current endpoint retrieves by file ID and does not check that the authenticated user owns the file. See [Authentication and authorization](backend-design.md#authentication-and-authorization).

## AI Agent endpoints

### `POST /add/context`

Answers a question using the default RAG documents (currently the bundled `LowBackPain.pdf`).

- **Service:** AI Agent
- **Content type:** `application/json`
- **Request body:**

```json
{
  "query": "What does the document say about recovery?"
}
```

- **Expected authentication:** Bearer token; the AI Agent loads the shared JWT resource-server configuration
- **Success response:** AI-generated answer as a string
- **Direct URL:** `http://localhost:8082/add/context`
- **Gateway URL:** `http://localhost:8080/common-ai-agent/add/context` (discovery route)

### `POST /add/user/context`

Answers a question using chunks for the supplied uploaded file. If `fileId` is present, the service synchronously fetches and processes the file before performing similarity search.

- **Service:** AI Agent
- **Content type:** `application/json`
- **Request body:**

```json
{
  "query": "Summarize this document.",
  "fileId": "file-id-from-upload"
}
```

- **Expected authentication:** Keycloak bearer token; the controller reads the JWT subject as `userId`
- **Search filter:** `fileId`, and `userId` when available
- **Success response:** AI-generated answer as a string
- **Direct URL:** `http://localhost:8082/add/user/context`
- **Gateway URL:** `http://localhost:8080/common-ai-agent/add/user/context` (discovery route)

Example:

```sh
curl -X POST http://localhost:8082/add/user/context \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"Summarize this document.","fileId":"file-id-from-upload"}'
```

### `POST /ask`

Sends a question directly to the configured chat model without vector retrieval or document context.

- **Service:** AI Agent
- **Content type:** `application/json`
- **Request body:**

```json
{
  "query": "Explain what a vector database is."
}
```

- **Expected authentication:** Bearer token; the AI Agent loads the shared JWT resource-server configuration
- **Success response:** AI-generated answer as a string
- **Direct URL:** `http://localhost:8082/ask`
- **Gateway URL:** `http://localhost:8080/common-ai-agent/ask` (discovery route)

## Authentication notes

Use an access token issued by the configured Keycloak realm in the `Authorization: Bearer <token>` header for user-facing operations. Current enforcement should be verified for User Login and Utility: their controller methods read a `Jwt` principal, but their application entry points do not explicitly import the shared JWT security configuration.

The AI Agent's Feign client currently uses client credentials when calling the Utility fetch endpoint. Its checked-in Keycloak client is public and does not have service accounts enabled, so this service-to-service token request requires configuration changes. See [Backend design](backend-design.md#authentication-and-authorization).

Keycloak's token and login endpoints are provided by Keycloak itself and are not application endpoints listed above.

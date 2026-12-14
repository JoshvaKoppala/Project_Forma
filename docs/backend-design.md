# Forma Backend Design

## Purpose and scope

This document describes the backend as it exists in the repository: its services, infrastructure, request flows, and known configuration gaps. It is intended as an implementation-oriented overview, not a production deployment specification.

## Architecture overview

Forma uses Spring Boot services for HTTP APIs and asynchronous file ingestion. Keycloak issues user tokens, Eureka provides service discovery, and Spring Cloud Config supplies application settings. The AI service uses Ollama for chat and embeddings and PostgreSQL/pgvector for document retrieval.

```mermaid
flowchart LR
    Mobile[Expo mobile client] -->|Bearer token / HTTP| Gateway[API Gateway]
    Mobile -->|Sign in| Keycloak[Keycloak]
    Gateway --> Login[User Login service]
    Gateway --> Utility[Utility service]
    Gateway --> AI[AI Agent service]
    Login --> Eureka[Eureka registry]
    Utility --> Eureka
    AI --> Eureka
    Login --> Config[Cloud Config Server]
    Utility --> Config
    AI --> Config
    Utility -->|Persist file| AppDB[(Application PostgreSQL)]
    Utility -->|FileUploadEvent: forma-topic| Kafka[Kafka]
    Kafka -->|Consume upload event| AI
    AI -->|Fetch file using Feign| Utility
    AI -->|Chunks / similarity search| VectorDB[(PostgreSQL + pgvector)]
    AI -->|Chat and embeddings| Ollama[Ollama]
    Keycloak --> KeycloakDB[(Keycloak PostgreSQL)]
```

The gateway has an explicit route for the login service and enables discovery-based routing for registered services. For direct service calls in local development, see the service ports below.

## Backend services

| Component | Local port | Responsibility |
|---|---:|---|
| `commonapigateway` | 8080 | Spring Cloud Gateway entry point. Has an explicit login route and a discovery locator for registered services. |
| `commonuserlogin` | 8081 | Small user endpoint that returns the authenticated user's `preferred_username`. |
| `commonaiagent` | 8082 | AI chat endpoints, default-document ingestion, uploaded-file ingestion, vector search, and context-aware responses. |
| `commonutility` | 8083 | Stores uploaded files and serves file bytes. Publishes upload events to Kafka. |
| `commonserviceregistry` | 8761 | Eureka server for service registration and discovery. |
| `commoncloudconfig` | 8888 | Spring Cloud Config Server backed by the configured Git repository. |
| `commoncore` | — | Shared security and Feign client configuration. It is a library, not a runtime service. |
| `baseproject` and `base-data-parent` | — | Maven parent projects that supply shared dependencies and dependency management. |

## Infrastructure

`docker-compose.yml` provides the local development dependencies:

| Dependency | Host port | Purpose |
|---|---:|---|
| Keycloak | 9090 | OAuth 2.0 / OpenID Connect identity provider. Imports `keycloak/forma_realm.json`. |
| PostgreSQL (`keycloak_db`) | 5433 | Keycloak database. |
| PostgreSQL (`vector_db`) | 5434 | Local pgvector database. |
| PostgreSQL (`forma_db`) | 5435 | Application relational database. |
| Kafka | 9092 | Upload-event transport; the application topic is `forma-topic`. |
| Ollama | 11434 by default | Local chat and embedding model runtime; run separately from Compose. |

The application datasource, Kafka, vector-store, model, and Keycloak issuer properties are loaded from the external Config Server repository. The exact mapping of every application property to a local container is therefore not fully defined in this repository.

## Main request and data flows

### File upload and ingestion

1. A client uploads a multipart file to the Utility service.
2. The Utility service records the uploader's ID, file name, content type, bytes, and upload time in the `FormaFile` entity.
3. After saving the file, the service publishes a `FileUploadEvent` containing the file ID, name, and user ID to Kafka topic `forma-topic`.
4. The AI Agent's Kafka consumer reads the event and calls the Utility service's fetch endpoint through Feign.
5. The AI Agent extracts text with Tika, splits it into token-sized chunks, attaches file/user metadata, and adds the documents to the vector store.

The context-query path also calls `ensureIngested` synchronously when a `fileId` is supplied. The current implementation does not keep an in-memory “already ingested” marker, so it fetches and processes the file again on each such query. The Kafka ingestion may also have processed the file already.

### Context-aware AI response

1. The AI Agent optionally ingests the requested uploaded file.
2. It creates a similarity search for the query. Uploaded-file searches filter by `fileId` and, when available, `userId`; requests without a file ID search documents tagged `source=default-rag`.
3. The service uses the top three matching documents as prompt context.
4. Spring AI's `ChatClient` sends the user's query and context to the configured Ollama chat model.
5. The `/ask` endpoint skips retrieval and sends only the user's query to the chat model.

### Default RAG document

On startup, `AiAgentRagFileIngestionService` reads the bundled `LowBackPain.pdf`, extracts and splits its text, removes existing vector records tagged `source=default-rag`, then stores the new chunks. If the PDF is absent or ingestion fails, the service logs the problem.

## Authentication and authorization

- `CommonSecurityConfig` defines stateless JWT resource-server security, disables CSRF, and requires authentication for all requests when the configuration is loaded.
- The AI Agent explicitly imports this shared security configuration. The User Login and Utility application entry points do not explicitly import it in the current source, although their controllers expect a `Jwt` principal for user-specific operations. Verify that JWT resource-server security is configured for those services before relying on it.
- The Feign client configuration requests an OAuth client-credentials token using registration ID `forma_client`, then places it in the `Authorization` header for the Utility service request.
- The checked-in Keycloak realm defines `forma_client` as a public client and sets `serviceAccountsEnabled` to `false`. A public client cannot obtain a service-account token. Configure a separate confidential service client and keep its secret server-side, or implement an appropriate user-token forwarding design.
- File upload records `userId`, but the current fetch endpoint loads a file by ID without checking that the authenticated user owns it. Add an ownership check before treating uploaded files as private to individual users.

## Configuration and local startup

Each service's `application.properties` points to `http://localhost:8888` and requests `forma` configuration with service-specific profiles. The Config Server itself reads from the Git URL in `Server/commoncloudconfig/src/main/resources/application.properties`.

## Logging

The services use Spring Boot's SLF4J/Logback logging, which writes application logs to the console by default. Application events include upload outcomes, Kafka event delivery, document-ingestion progress, and AI retrieval counts. Prompts, retrieved document text, file names, and user identifiers are intentionally excluded from application log messages.

Set logger levels with Spring Boot properties such as `logging.level.com.forma.microservice=DEBUG`; these can be supplied through the service configuration or the Config Server. Avoid enabling verbose framework or request-body logging in production unless sensitive data is properly protected.

Start local containers with `docker compose up -d`, then start the Eureka registry and Config Server before the services that depend on them. Start the API Gateway after the application services have registered with Eureka. Full commands and mobile startup instructions are in the [project README](../README.md).

## Current limitations and operational notes

- There is no API version prefix; the routes are currently unversioned.
- The uploaded-file ingestion path can run both from Kafka and on demand from a context query. It is synchronous in the query path and has no in-memory deduplication.
- The Utility service returns a generic upload error response and does not expose detailed upload failures to the client.
- The `FileUploadEvent` contains IDs and names, not file bytes; the consumer retrieves bytes from the Utility service.
- The checked-in Compose settings and Keycloak `start-dev` command are for local development only.

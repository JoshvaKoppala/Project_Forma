# Forma

Forma is a mobile application backed by Spring Boot microservices. The backend provides user-facing endpoints, file storage, and retrieval-augmented AI responses.

## Documentation

- [Backend design](docs/backend-design.md) — services, architecture, flows, configuration, and current limitations.
- [Backend endpoints](docs/backend-endpoints.md) — HTTP routes, payloads, and response behavior.

## Main components

- `Client/` — Expo and React Native mobile application.
- `Server/` — Spring Boot services for the API gateway, service discovery, configuration, login, file handling, and AI.
- `keycloak/` — development Keycloak realm import.
- `docker-compose.yml` — local PostgreSQL, pgvector, Keycloak, and Kafka infrastructure.

## Prerequisites

- Git
- Docker Compose
- Java 21
- Node.js and npm
- Ollama for the AI agent

## Start local infrastructure

From the repository root:

```sh
docker compose up -d
```

This starts:

- Keycloak at `http://localhost:9090`; the realm import is `keycloak/forma_realm.json`.
- PostgreSQL on host ports `5433`, `5434`, and `5435`.
- Kafka on host port `9092`.

The compose file uses development-only credentials. Do not use these credentials or `start-dev` Keycloak settings in production. Create a test user in the imported realm before signing in.

## Start the backend

The application services load settings from the Config Server at `http://localhost:8888`. The Config Server reads the `forma` configuration from the Git repository configured in `Server/commoncloudconfig/src/main/resources/application.properties`; make sure that repository is reachable.

Start each command in its own terminal, from the repository root. Start the registry and Config Server first, then the application services, and finally the gateway:

```sh
./Server/commonserviceregistry/mvnw -f Server/commonserviceregistry/pom.xml spring-boot:run
```

```sh
./Server/commoncloudconfig/mvnw -f Server/commoncloudconfig/pom.xml spring-boot:run
```

```sh
./Server/commonutility/mvnw -f Server/commonutility/pom.xml spring-boot:run
```

```sh
./Server/commonuserlogin/mvnw -f Server/commonuserlogin/pom.xml spring-boot:run
```

```sh
./Server/commonaiagent/mvnw -f Server/commonaiagent/pom.xml spring-boot:run
```

```sh
./Server/commonapigateway/mvnw -f Server/commonapigateway/pom.xml spring-boot:run
```

The AI agent uses Ollama. Pull the models expected by the development configuration:

```sh
ollama pull qwen2.5-coder:1.5b
ollama pull nomic-embed-text:v1.5
```

The default RAG document, `LowBackPain.pdf`, is bundled in the AI agent's resources and is ingested when that service starts.

## Start the mobile client

```sh
cd Client
npm ci
npm start
```

The client defaults to `http://10.0.2.2` on the Android emulator and `http://localhost` on iOS simulators. For a physical device, set `EXPO_PUBLIC_API_HOST` to the development machine's LAN address, such as `http://192.168.1.10`.

The mobile app uses the public Keycloak client. Never put a client secret in the mobile application. OAuth identity providers such as Google or GitHub require separate credentials in Keycloak and are not configured in this repository.

## Workout exercise library

The Workout tab loads exercises and 180p GIF media at runtime from the unauthenticated [ExerciseDB V1 free API](https://docs.ascendapi.com/products/edb-v1/overview). Results remain in screen state and are not persisted locally. The API's [caching guidance](https://docs.ascendapi.com/guides/caching) restricts caching unless the current plan permits it. The RapidAPI tier requires a secret key and must not be called directly from the mobile app.

## Tests

Run tests for an individual service with its Maven wrapper, for example:

```sh
./Server/commonuserlogin/mvnw -f Server/commonuserlogin/pom.xml test
```

## Development setup notes

- The AI agent's Feign client currently requests a service-account token using the `forma_client` registration. The checked-in realm defines `forma_client` as public and disables service accounts, so file fetches through that Feign client require an authentication/configuration change. See [Backend design](docs/backend-design.md#authentication-and-authorization).
- Application configuration and secrets are not all stored in this repository. Supply secrets through the appropriate local or deployment configuration; do not commit them.

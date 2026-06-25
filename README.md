# Train Ticket Graph API

A small REST API that loads the Train Ticket microservices dependency graph from a JSON file
and exposes it for querying/filtering by a client (e.g. a graph-visualization frontend).

## Data model

The graph is loaded once at startup from [`data/train-ticket-be.json`](data/train-ticket-be.json):

```json
{
  "nodes": [
    { "name": "frontend", "kind": "service", "language": "java", "path": "...", "publicExposed": true }
  ],
  "edges": [
    { "from": "frontend", "to": ["admin-basic-info-service"] }
  ]
}
```

- **Node** — a service (or external system) in the graph. Relevant fields:
  - `kind` — `"service"`, or a sink type such as `"rds"` / `"sql"` / `"sqs"`.
  - `publicExposed` — `true` if the service is reachable from outside the system.
  - `vulnerabilities` — optional list of known vulnerabilities found in that node.
- **Edge** — a directed dependency `from -> to`. `to` is an array, since one service can call
  several others; this is normalized to one-edge-per-target internally.

Types for all of the above live in [`src/types/index.ts`](src/types/index.ts).

## Project structure

```
src/
  index.ts                   Process entry point: loads env, starts the HTTP server,
                              wires up graceful shutdown (SIGTERM/SIGINT) and crash handlers
                              (uncaughtException/unhandledRejection).
  app.ts                     Express app setup: JSON body parsing, /health route,
                              mounts the node router at /api/nodes.
  routes/
    nodeRouter.ts             Defines the /api/nodes endpoints and binds them to controller actions.
  controllers/
    nodeController.ts         Request/response layer: reads query params, calls nodeService,
                              shapes the { nodes, edges } response.
  services/
    nodeService.ts            Loads the JSON graph and holds all graph-query logic
                              (lookups, filtering, traversal — see below).
  types/
    index.ts                  Shared TypeScript types/interfaces for the graph and API shapes.
data/
  train-ticket-be.json        The graph dataset (Train Ticket microservices + dependencies).
task/
  Home Exercise - Backslash.md  Original assignment description.
```

## How it works

### `NodeService` (`src/services/nodeService.ts`)

On construction, `NodeService` reads the JSON file once and builds lookup indexes so queries
don't have to re-scan the full node/edge arrays each time:

- `nodeIndexes` — `name -> index in nodeMap.nodes`, for O(1) node lookup by name.
- `edgeIndexes` — `from -> index in nodeMap.edges`, for O(1) lookup of a node's outgoing edge.
- `childToParentRelation` — `childName -> parent edge`, the reverse mapping, used to walk
  *upward* from a node to whatever points at it.

Query methods built on top of those indexes:

- `publicExposedFilter(value)` — names of all nodes where `publicExposed === !!value`.
- `vulnerabilityFilter()` — names of all nodes that have a non-empty `vulnerabilities` list.
- `getDescendantEdges(names)` — recursively walks `from -> to` starting at the given node
  names and returns every edge reachable below them (children, grandchildren, ...).
- `getParentEdges(names)` — the mirror operation: walks upward via `childToParentRelation`
  to return every edge that (transitively) leads into the given node names.
- `getNodeListFromEdges(edges)` — flattens a list of edges into the de-duplicated set of node
  names involved (`from` + all `to`).
- `getNodesByName(names)` — resolves a list of node names back into full node objects.
- `getAllItems()` — returns the raw loaded graph, unfiltered.

### `nodeController` (`src/controllers/nodeController.ts`)

Builds a filtered `{ nodes, edges }` subgraph by composing the `NodeService` primitives above:

- **`?publicExposed=true|false`** — starts from the matching nodes, pulls in every node/edge
  reachable *below* them (their dependency chain) via `getDescendantEdges`, and returns the
  union as a subgraph.
- **`?vulnerability=<truthy>`** — starts from nodes that have a vulnerability, and includes
  both their descendants *and* their ancestors (`getParentEdges`), since both "what a
  vulnerable service calls" and "what calls a vulnerable service" are useful for risk analysis.
- No query params — returns the full, unfiltered graph (`getAllItems()`).

This logic is intentionally kept in the controller for now rather than the service, since it's
response-shaping (deciding *which* primitives to combine for a given query) rather than a graph
operation in its own right.

## API

| Method | Path          | Query params                       | Description                                   |
|--------|---------------|-------------------------------------|------------------------------------------------|
| GET    | `/health`     | —                                   | Liveness check, returns `{ status: "ok" }`.   |
| GET    | `/api/nodes`  | `publicExposed=true\|false`        | Subgraph rooted at public/non-public nodes.   |
| GET    | `/api/nodes`  | `vulnerability=<any truthy value>` | Subgraph around vulnerable nodes.              |
| GET    | `/api/nodes`  | *(none)*                            | Full graph, as loaded from the JSON file.      |

All responses are `{ nodes: GraphNode[], edges: Edge[] }` (or the raw graph shape for the
unfiltered case), so the same shape can be fed directly into a graph-rendering frontend.

## Setup & running

```bash
npm install

# create a .env (optional — defaults shown)
echo "HOST=127.0.0.1" >> .env
echo "PORT=3000" >> .env

npm run dev     # ts-node-dev, auto-restarts on file changes
# or
npm run build   # compiles src/ -> dist/ via tsc
npm start        # runs the compiled dist/index.js
```

Example requests:

```bash
curl "http://localhost:3000/health"
curl "http://localhost:3000/api/nodes"
curl "http://localhost:3000/api/nodes?publicExposed=true"
curl "http://localhost:3000/api/nodes?vulnerability=true"
```

## Known issues / in-progress cleanup

- Validation logic must be improved, but need more time for write the validators for input data.
- Not all functions covered by types, need time for cover all of them.
- CodeStyle can be different from different functions, since it was written quickly
- Requirement point 2(Routes that end in Sink (rds/sql)), is not covered.
- AI was pretty bad with the mainteinability of the code, so most of the logic was rewrote. There might be places for covering tests and improvements.

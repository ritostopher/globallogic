export interface Vulnerability {
  file: string;
  severity: string;
  message: string;
  metadata: {
    cwe: string;
  };
}

export interface GraphNode {
  name: string;
  kind: string;
  language?: string;
  path?: string;
  publicExposed?: boolean;
  vulnerabilities?: Vulnerability[];
  metadata?: Record<string, unknown>;
}

export interface RawEdge {
  from: string;
  to: string | string[];
}

export interface Edge {
  from: string;
  to: string;
}

export interface RawGraph {
  nodes: GraphNode[];
  edges: RawEdge[];
}

/** A route is a sequence of node names forming a simple path. */
export type Route = string[];

export interface RoutesResponse {
  nodes: GraphNode[];
  edges: Edge[];
  routes: Route[];
  meta: {
    totalNodes: number;
    totalEdges: number;
    totalRoutes: number;
    appliedFilters: string[];
  };
}

export type FilterFn = (route: Route, nodeMap: Map<string, GraphNode>) => boolean;

export interface FilterDefinition {
  name: string;
  description: string;
  apply: FilterFn;
}

export type NodeFilterFn = (node: GraphNode) => boolean;

export interface NodeFilterDefinition {
  name: string;
  description: string;
  apply: NodeFilterFn;
}

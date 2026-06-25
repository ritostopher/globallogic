import * as fs from 'fs';
import * as path from 'path';

import { loadRawGraph, buildNodeMap, normalizeEdges } from '../graph/loader';
import { buildAdjacencyList, findAllRoutes } from '../graph/traversal';
import { getFilter } from '../filters';
import { getNodeFilter } from '../filters/nodeFilters';
import { GraphNode, RawGraph, Edge, Route, RoutesResponse } from '../types';

class NodeService {
  private readonly nodeMap: any;
  private readonly nodeIndexes: any;
  private readonly edgeIndexes: any;
  private readonly childToParentRelation: any;

  constructor() {
    this.nodeMap = this.loadRawData()

    this.buildNodeIndexes()
    this.buildEdgeIndexes()
    this.buildChildToParentEdgeRelations()
  }

  loadRawData(): RawGraph {
    const filePath = path.join(__dirname, '../../data/train-ticket-be.json');
    const raw = fs.readFileSync(filePath, 'utf-8');

    return JSON.parse(raw) as RawGraph;
  }

  buildNodeIndexes() {
    this.nodeIndexes = {}

    let index = 0
    for (const node of this.nodeMap.nodes) {
      this.nodeIndexes[node.name] = index

      ++index
    }
  }

  buildEdgeIndexes() {
    this.edgeIndexes = {}

    let index = 0
    for (const edge of this.nodeMap.edges) {
      this.edgeIndexes[edge.from] = index

      ++index
    }
  }

  buildChildToParentEdgeRelations() {
    this.childToParentRelation = {}

    for (const parentEdge of this.nodeMap.edges) {
      for (const childEdge of parentEdge.to) {
        this.childToParentRelation[childEdge] = parentEdge
      }
    }
  }

  getEdgeIndex(edgeName) {
    return this.edgeIndexes[edgeName] ?? null
  }

  getNodeIndex(nodeName) {
    return this.nodeIndexes[nodeName] ?? null
  }

  getParentEdge(childNode) {
    return this.childToParentRelation[childNode] ?? null
  }

  getAllItems() {
    return this.nodeMap
    return {
      nodes: Array.from(this.nodeMap.values()),
      edges: this.edges,
    };
  }

  publicExposedFilter(value) {
    const names = []

    this.nodeMap.nodes.filter(node => {
      if(node.publicExposed === !!value) {
        names.push(node.name)

        return true
      }

      return false
    });

    return names;
  }

  vulnerabilityFilter() {
    const names = []

    this.nodeMap.nodes.filter(node => {
      if(node.vulnerabilities) {
        names.push(node.name)

        return true
      }

      return false
    });

    return names;
  }

  getDescendantEdges(names: string[]): Edge[] {
    const result = [];

    for (const name of names) {
      const edgeIndex = this.getEdgeIndex(name)
      if (edgeIndex !== null) {
        result.push(this.nodeMap.edges[edgeIndex])

        const childsOfEdge = this.getDescendantEdges(this.nodeMap.edges[edgeIndex].to)
        if(childsOfEdge.length > 0) {
          result.push(...childsOfEdge)
        }
      }
    }

    return result
  }

  getParentEdges(names: string[]): Edge[] {
    const result = [];

    for (const name of names) {
      const parent = this.getParentEdge(name)
      if(!parent) {
        continue;
      }

      const edgeIndex = this.getEdgeIndex(parent.from)
      if (edgeIndex !== null) {
        result.push({from: parent.from, to: [name]})

        const parentsOfEdge = this.getParentEdges([parent])
        if(parentsOfEdge.length > 0) {
          result.push(...parentsOfEdge)
        }
      }
    }

    return result
  }

  getNodeListFromEdges(edges) {
    const result = [];
    for (const edge of edges) {
      result.push(edge.from)
      result.push(...edge.to)
    }

    return [...new Set(result)];
  }

  getNodesByName(nodeNameList) {
    const result = [];

    for (const name of nodeNameList) {
      const nodeIndex = this.getNodeIndex(name)
      if (nodeIndex !== null) {
        result.push(this.nodeMap.nodes[nodeIndex])
      }
    }

    return result
  }
}

export const nodeService = new NodeService();

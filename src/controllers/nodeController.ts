import { Router, Request, Response, Next } from 'express';
import { nodeService } from '../services/nodeService';

function filterPublicExposed(publicExposed) {
  const filteredNodes = nodeService.publicExposedFilter(publicExposed);
  const edges = nodeService.getDescendantEdges(filteredNodes);
  const descendantNodes = nodeService.getNodeListFromEdges(edges);

  const mergedNodeNames = [...new Set([...filteredNodes, ...descendantNodes])];
  const resultNodeList = nodeService.getNodesByName(mergedNodeNames);

  return {
    nodes: resultNodeList,
    edges
  }
}

function filterVulnerabilities() {
  const filteredNodes = nodeService.vulnerabilityFilter();

  const edges = nodeService.getDescendantEdges(filteredNodes);
  const parentEdges = nodeService.getParentEdges(filteredNodes);
  const resultEdgeList = [...edges, ...parentEdges];

  const descendantNodes = nodeService.getNodeListFromEdges(resultEdgeList);
  const mergedNodeNames = [...new Set([...filteredNodes, ...descendantNodes])];

  const resultNodeList = nodeService.getNodesByName(mergedNodeNames);

  return {
    nodes: resultNodeList,
    edges: resultEdgeList
  }
}

const getGraphAction = (req: Request, res: Response, next: Next) => {
  try {
    const { publicExposed, vulnerability } = req.query

    // Validation logic of the filter, or at the separate middleware

    if(publicExposed) {
      const {nodes, edges} = filterPublicExposed(publicExposed)

      return res.json({
        nodes,
        edges
      });
    }

    if(vulnerability) {
      const {nodes, edges} = filterVulnerabilities()

      return res.json({
        nodes,
        edges
      });
    }

    return res.json(nodeService.getAllItems());
  } catch(error) {
    console.error(`Error, in getAll action. ${error}`)

    return res.status(500).json({c: 1})
  }
}

module.exports = {
  getGraphAction
}

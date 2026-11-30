export interface GraphNode {
    id: string;
    name: string;
    x: number;
    y: number;
}

export interface GraphEdge {
    id: string;
    sourceId: string;
    targetId: string;
    weight: number;
    directed: boolean;
}

export interface GraphState {
    nodes: GraphNode[];
    edges: GraphEdge[];
    selectedNodeId?: string;
    selectedEdgeId?: string;
}

export type AlgorithmStepType =
  | 'visit'
  | 'enqueue'
  | 'dequeue'
  | 'check-edge'
  | 'relax'
  | 'finish'
  | 'path'

export interface AlgorithmStep {
  type: AlgorithmStepType
  nodeId?: string
  edgeId?: string
  visited: string[]
  frontier: string[]
  distances?: Record<string, number>
  parents?: Record<string, string | null>
  message: string
}

export interface SerializedGraph {
  version: 1
  nodes: GraphNode[]
  edges: GraphEdge[]
}
<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { Network, DataSet } from "vis-network/standalone";
import type { Network as NetworkType, Options } from "vis-network/standalone";
import { useGraphStore } from "../stores/graphStore";
import type { AlgorithmStep } from "../types/graph";

const props = defineProps<{
  currentStep?: AlgorithmStep | null;
}>();

const graphStore = useGraphStore();

const containerRef = ref<HTMLDivElement | null>(null);
let network: NetworkType | null = null;

const nodesDataSet = ref<DataSet<any> | null>(null);
const edgesDataSet = ref<DataSet<any> | null>(null);

const options: Options = {
  nodes: {
    shape: "circle",
    size: 30,
    font: {
      size: 16,
      color: "#ffffff",
      face: "Arial",
    },
    borderWidth: 2,
    shadow: true,
  },
  edges: {
    width: 2,
    smooth: false,
    font: {
      size: 14,
      align: "horizontal",
      vadjust: 0,
    },
    arrows: {
      to: {
        enabled: false,
      },
    },
  },
  physics: {
    enabled: false,
  },
  interaction: {
    hover: true,
    tooltipDelay: 200,
  },
};

function convertToVisFormat() {
  const visNodes = graphStore.nodes.map((node) => ({
    id: node.id,
    label: node.name,
    x: node.x,
    y: node.y,
    color: {
      background: "#3b82f6",
      border: "#1e40af",
      highlight: {
        background: "#8b5cf6",
        border: "#6d28d9",
      },
    },
  }));

  const visEdges = graphStore.edges.map((edge) => ({
    id: edge.id,
    from: edge.sourceId,
    to: edge.targetId,
    label: edge.weight.toString(),
    arrows: edge.directed ? "to" : undefined,
    color: {
      color: edge.directed ? "#22c55e" : "#3b82f6",
      highlight: "#f59e0b",
    },
  }));

  return { visNodes, visEdges };
}

//Подсветка на основе currentStep
function applyStepHighlight(step: AlgorithmStep | null | undefined) {
  if (!nodesDataSet.value || !edgesDataSet.value) return;

  //Сбрасываем цвета к дефолтным
  const { visNodes, visEdges } = convertToVisFormat();
  nodesDataSet.value.clear();
  edgesDataSet.value.clear();
  nodesDataSet.value.add(visNodes);
  edgesDataSet.value.add(visEdges);

  if (!step) return;

  const visitedUpdates = step.visited.map((nodeId) => ({
    id: nodeId,
    color: {
      background: "#22c55e",
      border: "#12803d",
    },
  }));

  const currentUpdates = step.nodeId
    ? [
        {
          id: step.nodeId,
          color: {
            background: "#f59e0b",
            border: "#d97706",
          },
        },
      ]
    : [];

  const edgeUpdates = step.edgeId
    ? [
        {
          id: step.edgeId,
          color: {
            color: "#f59e0b",
            highlight: "#f59e0b",
          },
          width: 4,
        },
      ]
    : [];

  nodesDataSet.value.update([...visitedUpdates, ...currentUpdates]);
  edgesDataSet.value.update(edgeUpdates);
}

onMounted(() => {
  // console.log("GraphCanvas монтируется...");
  // console.log("Контейнер:", containerRef.value);
  // console.log("Размеры:", containerRef.value?.getBoundingClientRect());

  if (!containerRef.value) {
    console.error("Контейнер не найден!");
    return;
  }

  const { visNodes, visEdges } = convertToVisFormat();
  // console.log("Конвертированные узлы:", visNodes);
  // console.log("Конвертированные рёбра:", visEdges);

  nodesDataSet.value = new DataSet(visNodes);
  edgesDataSet.value = new DataSet(visEdges);

  const data = {
    nodes: nodesDataSet.value,
    edges: edgesDataSet.value,
  };

  network = new Network(containerRef.value, data, options);
  // console.log("Network создан:", network);

  setTimeout(() => {
    network?.redraw();
    network?.fit();
  }, 100);

  network.on("click", (params) => {
    // console.log("Клик по графу:", params);
    if (params.nodes.length > 0) {
      graphStore.selectedNodeId = params.nodes[0];
      graphStore.selectedEdgeId = undefined;
    } else if (params.edges.length > 0) {
      graphStore.selectedEdgeId = params.edges[0];
      graphStore.selectedNodeId = undefined;
    } else {
      graphStore.selectedNodeId = undefined;
      graphStore.selectedEdgeId = undefined;
    }
  });

  network.on("dragEnd", (params) => {
    if (params.nodes.length > 0) {
      const nodeId = params.nodes[0];
      const position = network!.getPosition(nodeId);
      // console.log("Перетащили узел:", nodeId, "на позицию:", position);
      graphStore.updateNodePosition(nodeId, position.x, position.y);
    }
  });
});

watch(
  () => [graphStore.nodes, graphStore.edges],
  () => {
    // console.log("Стор изменился, перерисовываем...");
    if (!nodesDataSet.value || !edgesDataSet.value) return;

    const { visNodes, visEdges } = convertToVisFormat();
    nodesDataSet.value.clear();
    edgesDataSet.value.clear();
    nodesDataSet.value.add(visNodes);
    edgesDataSet.value.add(visEdges);

    applyStepHighlight(props.currentStep);
  },
  { deep: true },
);

watch(
  () => props.currentStep,
  (step) => {
    applyStepHighlight(step);
  },
);

// Подсвечивание выбранного узла при изменении из панелей
watch(
  () => graphStore.selectedNodeId,
  (nodeId) => {
    if (!network || !nodesDataSet.value || !edgesDataSet.value) return;

    const { visNodes, visEdges } = convertToVisFormat();

    if (nodeId) {
      const selectedNodeIndex = visNodes.findIndex((n) => n.id === nodeId);
      if (selectedNodeIndex !== -1) {
        (visNodes[selectedNodeIndex] as any).color = {
          background: "#8b5cf6",
          border: "#6d28d9",
        };
      }

      visEdges.forEach((e) => {
        if (e.from === nodeId || e.to === nodeId) {
          (e as any).color = {
            color: "#f59e0b",
            highlight: "#f59e0b",
          };
          (e as any).width = 3;
        }
      });
    }

    nodesDataSet.value.clear();
    edgesDataSet.value.clear();
    nodesDataSet.value.add(visNodes);
    edgesDataSet.value.add(visEdges);
  }
);

// Подсвечивание выбранного ребра при изменении из панели
watch(
  () => graphStore.selectedEdgeId,
  (edgeId) => {
    if (!network || !nodesDataSet.value || !edgesDataSet.value) return;

    const { visNodes, visEdges } = convertToVisFormat();

    if (edgeId) {
      const selectedEdgeIndex = visEdges.findIndex((e) => e.id === edgeId);
      if (selectedEdgeIndex !== -1) {
        (visEdges[selectedEdgeIndex] as any).color = {
          color: "#f59e0b",
          highlight: "#f59e0b",
        };
        (visEdges[selectedEdgeIndex] as any).width = 3;
      }
    }

    nodesDataSet.value.clear();
    edgesDataSet.value.clear();
    nodesDataSet.value.add(visNodes);
    edgesDataSet.value.add(visEdges);
  }
);

defineExpose({
  fit: () => network?.fit(),
  zoomIn: () => {
    const scale = network?.getScale() || 1;
    network?.moveTo({ scale: scale * 1.2 });
  },
  zoomOut: () => {
    const scale = network?.getScale() || 1;
    network?.moveTo({ scale: scale * 0.8 });
  },
});
</script>

<template>
  <div ref="containerRef" class="graph-canvas"></div>
</template>

<style scoped>
.graph-canvas {
  width: 100%;
  height: 100vh;
  background: #f8fafc;
  position: relative;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>

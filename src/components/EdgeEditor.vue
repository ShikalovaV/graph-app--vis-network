<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useGraphStore } from "../stores/graphStore";

const graphStore = useGraphStore();

const sourceId = ref<string>("");
const targetId = ref<string>("");
const weight = ref<number>(1);
const directed = ref<boolean>(true);

const selectedEdge = computed(() => {
  if (!graphStore.selectedEdgeId) return null;
  return graphStore.edges.find((e) => e.id === graphStore.selectedEdgeId);
});

// Сбрасываем выделение, если ребро было удалено
watch(
  () => graphStore.edges.length,
  () => {
    if (graphStore.selectedEdgeId) {
      const exists = graphStore.edges.find(e => e.id === graphStore.selectedEdgeId);
      if (!exists) {
        graphStore.selectedEdgeId = undefined;
      }
    }
  }
);

function addEdge() {
  if (!sourceId.value || !targetId.value) {
    alert("Выберите оба узла");
    return;
  }

  if (sourceId.value === targetId.value) {
    alert("Нельзя создать петлю (ребро из узла в себя)");
    return;
  }

  try {
    const edgeId = graphStore.addEdge(
      sourceId.value,
      targetId.value,
      directed.value,
      weight.value
    );

    graphStore.selectedEdgeId = edgeId;

    sourceId.value = "";
    targetId.value = "";
    weight.value = 1;
  } catch (error) {
    alert(error instanceof Error ? error.message : "Ошибка при создании ребра");
  }
}

// При выборе ребра заполняем форму его данными
watch(selectedEdge, (edge) => {
  if (edge) {
    weight.value = edge.weight;
    directed.value = edge.directed;
  }
});

function getNodeName(nodeId: string): string {
  const node = graphStore.nodes.find(n => n.id === nodeId);
  return node?.name || nodeId;
}
</script>

<template>
  <div class="edge-editor">
    <h3>Рёбра графа</h3>

    <div class="add-edge">
      <div class="form-row">
        <label>Из узла:</label>
        <select v-model="sourceId">
          <option value="">Выберите узел</option>
          <option v-for="node in graphStore.nodes" :key="node.id" :value="node.id">
            {{ node.name }}
          </option>
        </select>
      </div>

      <div class="form-row">
        <label>В узел:</label>
        <select v-model="targetId">
          <option value="">Выберите узел</option>
          <option v-for="node in graphStore.nodes" :key="node.id" :value="node.id">
            {{ node.name }}
          </option>
        </select>
      </div>

      <div class="form-row">
        <label>Вес:</label>
        <input
          v-model.number="weight"
          type="number"
          min="0"
          step="1"
        />
      </div>

      <div class="form-row checkbox-row">
        <label>
          <input type="checkbox" v-model="directed" />
          Направленное
        </label>
      </div>

      <button @click="addEdge" :disabled="!sourceId || !targetId">
        Добавить ребро
      </button>
    </div>

    <div class="edges-list">
      <div
        v-for="edge in graphStore.edges"
        :key="edge.id"
        class="edge-item"
        :class="{ selected: edge.id === graphStore.selectedEdgeId }"
        @click="graphStore.selectedEdgeId = edge.id"
      >
        <div class="edge-info">
          <span class="edge-nodes">
            {{ getNodeName(edge.sourceId) }} → {{ getNodeName(edge.targetId) }}
          </span>
          <span class="edge-weight">Вес: {{ edge.weight }}</span>
          <span class="edge-type" :class="{ directed: edge.directed }">
            {{ edge.directed ? '→' : '—' }}
          </span>
        </div>
        <button
          class="delete-btn"
          @click.stop="graphStore.deleteEdge(edge.id)"
          title="Удалить ребро"
        >
          ×
        </button>
      </div>
      <div v-if="graphStore.edges.length === 0" class="empty-message">
        Нет рёбер. Добавьте первое ребро выше.
      </div>
    </div>
  </div>
</template>

<style scoped>
.edge-editor {
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(8px);
  padding: 16px;
  border-radius: 12px;
  color: white;
  width: 100%;
  box-sizing: border-box;
  font-family: "Segoe UI", sans-serif;
}

.edge-editor h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.add-edge {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-row label {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
}

.form-row select,
.form-row input[type="number"] {
  padding: 8px 12px;
  border: 1px solid #475569;
  border-radius: 6px;
  font-size: 13px;
  background: #1e293b;
  color: white;
}

.form-row input[type="number"] {
  width: 100%;
  box-sizing: border-box;
}

.checkbox-row {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.checkbox-row label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 13px;
  color: white;
}

.add-edge > button {
  padding: 8px 16px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.2s;
  margin-top: 4px;
}

.add-edge > button:hover:not(:disabled) {
  background: #2563eb;
}

.add-edge > button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.edges-list {
  max-height: 200px;
  overflow-y: auto;
  margin-bottom: 16px;
  border: 1px solid #475569;
  border-radius: 6px;
  padding: 8px;
  background: rgba(15, 23, 42, 0.5);
}

.edge-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 4px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.edge-item:hover {
  background: rgba(255, 255, 255, 0.1);
}

.edge-item.selected {
  background: rgba(59, 130, 246, 0.3);
  border: 1px solid #3b82f6;
}

.edge-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.edge-nodes {
  font-weight: 500;
  font-size: 13px;
}

.edge-weight {
  font-size: 12px;
  color: #94a3b8;
}

.edge-type {
  font-size: 14px;
  color: #94a3b8;
}

.edge-type.directed {
  color: #22c55e;
}

.delete-btn {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 18px;
  cursor: pointer;
  padding: 0 4px;
  line-height: 1;
}

.delete-btn:hover {
  color: #dc2626;
}

.empty-message {
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
  padding: 16px;
}
</style>
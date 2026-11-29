<script setup lang="ts">
import { onMounted } from 'vue';
import { useGraphStore } from './stores/graphStore';
import GraphCanvas from './components/GraphCanvas.vue';

const graphStore = useGraphStore();

onMounted(() => {
  const nodeA = graphStore.addNode('A', 200, 200);
  const nodeB = graphStore.addNode('B', 400, 200);
  const nodeC = graphStore.addNode('C', 300, 350);
  
  graphStore.addEdge(nodeA, nodeB, true, 5);
  graphStore.addEdge(nodeB, nodeC, false, 3);
  
  console.log('Узлы добавлены:', graphStore.nodes.length);
});
</script>

<template>
  <GraphCanvas />
</template>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#app {
  width: 100%;
  height: 100vh;
  margin: 0;
  padding: 0;
}
</style>
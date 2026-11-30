<template>
  <AnalyticsModelModal
    :show="show"
    :initialConfig="initialConfig"
    :editingModel="editingModel"
    @close="$emit('close')"
    @saved="$emit('saved', $event)"
    @applied="$emit('applied', $event)"
  />
</template>

<script setup>
import AnalyticsModelModal from './AnalyticsModelModal.vue'

defineProps({
  show: { type: Boolean, default: false },
  initialConfig: { type: Object, default: null },
  editingModel: { type: Object, default: null }
})

defineEmits(['close', 'saved', 'applied'])
</script>
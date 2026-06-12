<template>
  <el-steps :active="activeIndex" finish-status="success" align-center>
    <el-step
      v-for="(stage, idx) in stages"
      :key="stage.title"
      :title="stage.title"
      :description="stepDescription(stage, idx)"
      :status="stepStatus(stage, idx)"
    />
  </el-steps>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ContractStage } from '@/types';
import { formatCurrency } from '@/utils/format';

const props = defineProps<{ stages: ContractStage[] }>();

const activeIndex = computed(() => props.stages.filter(stage => stage.completed).length);

function stepDescription(stage: ContractStage, idx: number) {
  const base = `${formatCurrency(stage.amount)} · ${stage.dueDate}`;
  if (stage.completed) return `${base} ✓ 已完成`;
  if (stage.acceptance?.status === 'submitted') return `${base} ⏳ 待验收`;
  if (stage.acceptance?.status === 'rejected') return `${base} ✗ 已驳回`;
  if (idx > 0 && !props.stages[idx - 1]?.completed) return `${base} 🔒 未解锁`;
  return base;
}

function stepStatus(stage: ContractStage, idx: number) {
  if (stage.completed) return 'success';
  if (stage.acceptance?.status === 'submitted') return 'process';
  if (stage.acceptance?.status === 'rejected') return 'error';
  if (idx > 0 && !props.stages[idx - 1]?.completed) return 'wait';
  return 'process';
}
</script>

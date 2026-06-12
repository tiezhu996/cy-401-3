<template>
  <section class="page">
    <el-page-header @back="$router.push('/dashboard')">
      <template #content>
        <span>{{ contract?.contractNo || '合同详情' }}</span>
      </template>
    </el-page-header>

    <el-card v-if="contract" class="section" shadow="never">
      <template #header>
        <div class="contract-header">
          <div>
            <h1>{{ contract.contractNo }}</h1>
            <p class="muted">{{ contract.requirement?.title }}</p>
          </div>
          <StatusBadge :status="contract.status" />
        </div>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="总金额">{{ formatCurrency(contract.totalAmount) }}</el-descriptions-item>
        <el-descriptions-item label="付款方式">{{ paymentLabel }}</el-descriptions-item>
        <el-descriptions-item label="甲方"><UserAvatar :user="contract.buyer" /></el-descriptions-item>
        <el-descriptions-item label="乙方"><UserAvatar :user="contract.freelancer" /></el-descriptions-item>
      </el-descriptions>

      <div class="section">
        <ProgressSteps :stages="contract.stages" />
      </div>

      <div v-if="contract.status === 'pending_sign'" class="section">
        <el-button type="primary" @click="contractStore.signContract(contract.id)">签署确认</el-button>
      </div>
    </el-card>

    <div v-if="contract && isActiveContract" class="section">
      <el-card
        v-for="(stage, index) in contract.stages"
        :key="index"
        class="stage-card"
        :class="{ 'stage-locked': !isStageUnlocked(index), 'stage-completed': stage.completed }"
        shadow="never"
      >
        <template #header>
          <div class="stage-header">
            <div class="stage-title-row">
              <el-tag v-if="!isStageUnlocked(index)" type="info" size="small" effect="dark">未解锁</el-tag>
              <el-tag v-else-if="stage.completed" type="success" size="small" effect="dark">已完成</el-tag>
              <el-tag v-else-if="stage.acceptance?.status === 'submitted'" type="warning" size="small" effect="dark">待验收</el-tag>
              <el-tag v-else-if="stage.acceptance?.status === 'rejected'" type="danger" size="small" effect="dark">已驳回</el-tag>
              <el-tag v-else type="primary" size="small" effect="dark">进行中</el-tag>
              <span class="stage-name">{{ stage.title }}</span>
            </div>
            <span class="stage-amount">{{ formatCurrency(stage.amount) }}</span>
          </div>
        </template>

        <template v-if="isStageUnlocked(index)">
          <el-descriptions :column="2" size="small" border>
            <el-descriptions-item label="截止日期">{{ stage.dueDate }}</el-descriptions-item>
            <el-descriptions-item label="提交时间">{{ stage.submittedAt || '-' }}</el-descriptions-item>
            <el-descriptions-item v-if="stage.completedAt" label="完成时间">{{ stage.completedAt }}</el-descriptions-item>
            <el-descriptions-item v-if="stage.acceptance?.reviewedAt" label="验收时间">{{ stage.acceptance.reviewedAt }}</el-descriptions-item>
          </el-descriptions>

          <div v-if="stage.acceptance?.status === 'rejected' && stage.acceptance?.comment" class="reject-reason">
            <el-alert type="error" :closable="false" title="驳回原因">
              {{ stage.acceptance.comment }}
            </el-alert>
          </div>

          <div class="deliverables-section">
            <h4>交付物</h4>
            <el-empty v-if="!stage.deliverables || stage.deliverables.length === 0" description="暂无交付物" :image-size="48" />
            <el-table v-else :data="stage.deliverables" size="small" stripe>
              <el-table-column label="文件名" prop="fileName" />
              <el-table-column label="上传时间" prop="uploadedAt" width="180">
                <template #default="{ row }">{{ formatDate(row.uploadedAt) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ row }">
                  <el-link type="primary" :href="`/api/files/${row.fileId}/download`" target="_blank">下载</el-link>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div v-if="!stage.completed" class="stage-actions">
            <template v-if="isFreelancer">
              <el-upload
                :auto-upload="false"
                :show-file-list="false"
                :on-change="(f: any) => handleFileSelect(index, f)"
                accept="*"
              >
                <el-button size="small" :loading="uploadingIndex === index" :disabled="stage.acceptance?.status === 'submitted'">
                  上传交付物
                </el-button>
              </el-upload>
              <el-button
                v-if="stage.deliverables && stage.deliverables.length > 0"
                type="primary"
                size="small"
                :disabled="stage.acceptance?.status === 'submitted'"
                @click="handleSubmitStage(index)"
              >
                提交验收
              </el-button>
            </template>

            <template v-if="isBuyer && stage.acceptance?.status === 'submitted'">
              <el-button type="success" size="small" @click="handleReviewStage(index, true)">验收通过</el-button>
              <el-button type="danger" size="small" @click="handleReviewStage(index, false)">驳回</el-button>
            </template>
          </div>

          <div v-if="stage.acceptance?.status === 'accepted'" class="acceptance-info">
            <el-tag type="success" effect="plain" size="small">验收通过</el-tag>
            <span v-if="stage.acceptance.comment" class="acceptance-comment">{{ stage.acceptance.comment }}</span>
          </div>
        </template>

        <div v-else class="stage-locked-hint">
          <el-icon><Lock /></el-icon>
          <span>请先完成上一阶段「{{ contract.stages[index - 1]?.title }}」的验收</span>
        </div>
      </el-card>
    </div>
  </section>

  <el-dialog v-model="reviewDialogVisible" :title="reviewAccepted ? '确认验收通过' : '驳回验收'" width="480px">
    <el-form>
      <el-form-item :label="reviewAccepted ? '验收备注（可选）' : '驳回原因'">
        <el-input v-model="reviewComment" type="textarea" :rows="3" :placeholder="reviewAccepted ? '可填写验收备注...' : '请填写驳回原因...'" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="reviewDialogVisible = false">取消</el-button>
      <el-button :type="reviewAccepted ? 'success' : 'danger'" @click="confirmReview">确认</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Lock } from '@element-plus/icons-vue';
import ProgressSteps from '@/components/common/ProgressSteps.vue';
import StatusBadge from '@/components/common/StatusBadge.vue';
import UserAvatar from '@/components/common/UserAvatar.vue';
import { useContractStore } from '@/stores/contract';
import { useUserStore } from '@/stores/user';
import { PaymentMode } from '@/types/enums';
import { formatCurrency, formatDate } from '@/utils/format';

const props = defineProps<{ id: string }>();
const contractStore = useContractStore();
const userStore = useUserStore();
const contract = computed(() => contractStore.currentContract);

const uploadingIndex = ref<number | null>(null);
const reviewDialogVisible = ref(false);
const reviewAccepted = ref(false);
const reviewStageIndex = ref(0);
const reviewComment = ref('');

const paymentLabel = computed(() =>
  contract.value?.paymentMode === PaymentMode.OneTime ? '一次性付款' : '分阶段付款'
);

const isActiveContract = computed(() => {
  const s = contract.value?.status;
  return s === 'active' || s === 'pending_review';
});

const isFreelancer = computed(() => {
  const userId = userStore.user?.id;
  return userId && contract.value?.freelancerId === userId;
});

const isBuyer = computed(() => {
  const userId = userStore.user?.id;
  return userId && contract.value?.buyerId === userId;
});

function isStageUnlocked(index: number) {
  if (!contract.value) return false;
  if (index === 0) return true;
  return contract.value.stages[index - 1]?.completed === true;
}

async function handleFileSelect(stageIndex: number, uploadFile: any) {
  if (!contract.value) return;
  try {
    uploadingIndex.value = stageIndex;
    await contractStore.uploadDeliverable(contract.value.id, stageIndex, uploadFile.raw);
    ElMessage.success('交付物上传成功');
  } catch (e: any) {
    ElMessage.error(e.message || '上传失败');
  } finally {
    uploadingIndex.value = null;
  }
}

async function handleSubmitStage(stageIndex: number) {
  if (!contract.value) return;
  try {
    await ElMessageBox.confirm(
      `确认提交阶段「${contract.value.stages[stageIndex].title}」进行验收？`,
      '提交验收',
      { type: 'warning' }
    );
    await contractStore.submitStage(contract.value.id, stageIndex);
    ElMessage.success('已提交验收，等待甲方确认');
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '提交失败');
    }
  }
}

function handleReviewStage(stageIndex: number, accepted: boolean) {
  reviewStageIndex.value = stageIndex;
  reviewAccepted.value = accepted;
  reviewComment.value = '';
  reviewDialogVisible.value = true;
}

async function confirmReview() {
  if (!contract.value) return;
  if (!reviewAccepted.value && !reviewComment.value.trim()) {
    ElMessage.warning('驳回时请填写原因');
    return;
  }
  try {
    await contractStore.reviewStage(contract.value.id, reviewStageIndex.value, {
      stageIndex: reviewStageIndex.value,
      accepted: reviewAccepted.value,
      comment: reviewComment.value || undefined
    });
    reviewDialogVisible.value = false;
    ElMessage.success(reviewAccepted.value ? '验收通过' : '已驳回');
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败');
  }
}

onMounted(() => contractStore.fetchDetail(props.id));
</script>

<style scoped>
.contract-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.contract-header h1 {
  margin: 0;
  font-size: 24px;
}

.stage-card {
  margin-bottom: 16px;
  transition: opacity 0.3s;
}

.stage-card.stage-locked {
  opacity: 0.55;
  pointer-events: none;
}

.stage-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stage-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stage-name {
  font-size: 16px;
  font-weight: 600;
}

.stage-amount {
  font-size: 16px;
  color: var(--el-color-primary);
  font-weight: 600;
}

.deliverables-section {
  margin-top: 16px;
}

.deliverables-section h4 {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.stage-actions {
  margin-top: 16px;
  display: flex;
  gap: 8px;
  align-items: center;
}

.stage-locked-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--el-text-color-placeholder);
  font-size: 13px;
  padding: 8px 0;
}

.reject-reason {
  margin-top: 12px;
}

.acceptance-info {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.acceptance-comment {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>

<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <button class="h5-back" @click="$router.push('/h5/home')">
          <el-icon><ArrowLeft /></el-icon>首页
        </button>
        <span class="h5-header-title">支付结果</span>
        <span style="width:46px"></span>
      </header>

      <main class="result-main h5-card" aria-live="polite">
        <el-result
          :icon="view.icon"
          :title="view.title"
          :sub-title="view.subtitle"
        >
          <template v-if="checking" #icon><el-icon class="is-loading"><Loading /></el-icon></template>
          <template #extra>
            <strong v-if="amount != null">{{ money(amount) }}</strong>
            <div v-if="paymentNo" class="payment-no">支付单号 {{ paymentNo }}</div>
            <div class="result-actions">
              <el-button v-if="canRetryPolling" type="primary" @click="restart">重新查询</el-button>
              <el-button @click="$router.replace('/h5/my-orders')">配件订单</el-button>
              <el-button @click="$router.replace('/h5/history')">维修记录</el-button>
            </div>
          </template>
        </el-result>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getClientPaymentStatus, isOfflineDemo } from '../../api';

import { money } from './money';

const amount = ref<number | null>(null);
type ResultState = 'missing' | 'loading' | 'pending' | 'success' | 'refunded' | 'failed' | 'closed' | 'error' | 'timeout';

const route = useRoute();
const paymentNo = computed(() => {
  const value = route.query.out_trade_no ?? route.query.paymentNo;
  return typeof value === 'string' ? value : '';
});
const resultState = ref<ResultState>('loading');
let timer: ReturnType<typeof setInterval> | undefined;
let attempts = 0;
let polling = false;
let errors = 0;

const VIEWS: Record<ResultState, { icon: 'success' | 'warning' | 'error' | 'info'; title: string; subtitle: string }> = {
  missing: { icon: 'warning', title: '缺少支付单号', subtitle: '请从配件订单或维修记录查看状态' },
  loading: { icon: 'info', title: '正在确认支付结果', subtitle: '请稍候' },
  pending: { icon: 'info', title: '支付结果确认中', subtitle: '正在自动查询，如已扣款请勿重复支付' },
  success: { icon: 'success', title: '支付成功', subtitle: '订单已进入下一步处理' },
  refunded: { icon: 'info', title: '款项已退款', subtitle: '如有疑问请联系门店' },
  failed: { icon: 'error', title: '支付失败', subtitle: '请返回订单重新支付' },
  closed: { icon: 'warning', title: '支付已关闭', subtitle: '请返回订单重新发起支付' },
  error: { icon: 'error', title: '查询失败', subtitle: '请检查网络后重新查询' },
  timeout: { icon: 'warning', title: '暂未确认到账', subtitle: '如已扣款请勿重复支付，请稍后重新查询' },
};

const view = computed(() => VIEWS[resultState.value]);
const checking = computed(() => ['loading', 'pending'].includes(resultState.value));
const canRetryPolling = computed(() =>
  ['error', 'timeout'].includes(resultState.value),
);

function stopPolling() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
}

async function poll() {
  if (polling || !paymentNo.value) return;
  polling = true;
  attempts += 1;
  try {
    const res: any = await getClientPaymentStatus(paymentNo.value);
    const status = Number(res.data?.paymentStatus);
    errors = 0;
    amount.value = res.data?.amount ?? null;
    if (status === 1) {
      resultState.value = 'success';
      stopPolling();
    } else if (status === 2) {
      resultState.value = 'refunded';
      stopPolling();
    } else if (status === 3) {
      resultState.value = 'failed';
      stopPolling();
    } else if (status === 4) {
      resultState.value = 'closed';
      stopPolling();
    } else {
      resultState.value = 'pending';
    }
  } catch {
    if (++errors >= 3) {
      resultState.value = 'error';
      stopPolling();
    }
  } finally {
    polling = false;
    if (attempts >= 30 && ['loading', 'pending'].includes(resultState.value)) {
      resultState.value = 'timeout';
      stopPolling();
    }
  }
}

function restart() {
  attempts = 0;
  errors = 0;
  resultState.value = 'loading';
  poll();
  if (!timer) {
    timer = setInterval(poll, 2000);
  }
}

onMounted(() => {
  if (!paymentNo.value) {
    resultState.value = 'missing';
    return;
  }
  if (isOfflineDemo) {
    resultState.value = 'success';
    return;
  }
  restart();
});

onBeforeUnmount(stopPolling);
</script>

<style scoped>
.result-main { padding: 14px 0; }
.result-main :deep(.el-result) { padding: 22px 16px; }
.result-main :deep(.el-result__extra) { width: 100%; margin-top: 18px; }
.is-loading { color: var(--brand); font-size: 54px; }
strong { font-size: 26px; }
.result-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 22px; }
.result-actions .el-button { margin: 0; height: 42px; }
.result-actions .el-button--primary { grid-column: 1 / -1; }
.payment-no {
  margin-top: 8px;
  text-align: center;
  color: var(--text-2);
  font-size: 12px;
  word-break: break-all;
}
</style>

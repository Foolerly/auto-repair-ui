<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <button class="h5-back" @click="$router.push('/h5/home')">
          <el-icon><ArrowLeft /></el-icon>返回
        </button>
        <span class="h5-header-title">支付结果</span>
        <span style="width:58px"></span>
      </header>

      <main class="result-main">
        <el-result
          :icon="view.icon"
          :title="view.title"
          :sub-title="view.subtitle"
        >
          <template #extra>
            <div class="result-actions">
              <el-button v-if="canRetryPolling" type="primary" @click="restart">重新查询</el-button>
              <el-button @click="$router.push('/h5/home')">返回首页</el-button>
            </div>
          </template>
        </el-result>
        <div v-if="paymentNo" class="payment-no">支付单号 {{ paymentNo }}</div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getClientPaymentStatus, isOfflineDemo } from '../../api';

type ResultState = 'loading' | 'pending' | 'success' | 'refunded' | 'failed' | 'closed' | 'error' | 'timeout';

const route = useRoute();
const paymentNo = computed(() => {
  const value = route.query.out_trade_no ?? route.query.paymentNo;
  return typeof value === 'string' ? value : '';
});
const resultState = ref<ResultState>('loading');
let timer: ReturnType<typeof setInterval> | undefined;
let attempts = 0;
let polling = false;

const VIEWS: Record<ResultState, { icon: 'success' | 'warning' | 'error' | 'info'; title: string; subtitle: string }> = {
  loading: { icon: 'info', title: '正在确认支付结果', subtitle: '请稍候' },
  pending: { icon: 'info', title: '支付结果确认中', subtitle: '支付宝通知可能稍有延迟' },
  success: { icon: 'success', title: '支付成功', subtitle: '订单已进入下一步处理' },
  refunded: { icon: 'info', title: '款项已退款', subtitle: '如有疑问请联系门店' },
  failed: { icon: 'error', title: '支付失败', subtitle: '请返回订单重新支付' },
  closed: { icon: 'warning', title: '支付已关闭', subtitle: '请返回订单重新发起支付' },
  error: { icon: 'error', title: '查询失败', subtitle: '请检查网络后重新查询' },
  timeout: { icon: 'warning', title: '暂未确认到账', subtitle: '可稍后重新查询支付结果' },
};

const view = computed(() => VIEWS[resultState.value]);
const canRetryPolling = computed(() =>
  ['error', 'timeout', 'pending'].includes(resultState.value),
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
    resultState.value = attempts >= 3 ? 'error' : 'pending';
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
  resultState.value = 'loading';
  poll();
  if (!timer) {
    timer = setInterval(poll, 2000);
  }
}

onMounted(() => {
  if (!paymentNo.value) {
    resultState.value = 'error';
    return;
  }
  if (isOfflineDemo) {
    resultState.value = 'success';
    return;
  }
  poll();
  timer = setInterval(poll, 2000);
});

onBeforeUnmount(stopPolling);
</script>

<style scoped>
.h5-page { min-height: 100vh; background: #f5f7fa; }
.result-main { padding: 56px 20px 32px; }
.result-actions { display: flex; justify-content: center; gap: 10px; }
.payment-no {
  margin-top: 8px;
  text-align: center;
  color: var(--text-2);
  font-size: 12px;
  word-break: break-all;
}
</style>

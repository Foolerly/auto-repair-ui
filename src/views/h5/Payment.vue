<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <button class="h5-back" @click="router.back()"><el-icon><ArrowLeft /></el-icon>返回</button>
        <span class="h5-header-title">维修结算</span>
        <span class="spacer"></span>
      </header>
      <main class="h5-card checkout">
        <el-skeleton v-if="fetching" :rows="4" animated />
        <template v-else-if="!order">
          <p>工单加载失败</p>
          <el-button @click="load">重新加载</el-button>
        </template>
        <template v-else-if="order.workOrderStatus !== 5 || !amount">
          <p>{{ order.workOrderStatus !== 5 ? '当前工单无需付款' : '金额待确认，请联系门店' }}</p>
          <el-button @click="router.replace('/h5/order/' + order.id)">查看工单</el-button>
        </template>
        <template v-else>
          <span>应付金额</span>
          <strong>{{ money(amount) }}</strong>
          <div class="row">工单号 <b>{{ order.orderNo }}</b></div>
          <div class="row">支付方式 <b><el-icon><CircleCheckFilled /></el-icon> {{ isOfflineDemo ? '模拟支付' : '支付宝' }}</b></div>
          <el-button type="primary" size="large" class="pay" @click="handlePay" :loading="loading">
            {{ loading ? '正在提交' : isOfflineDemo ? '模拟支付' : '支付宝支付' }} {{ money(amount) }}
          </el-button>
          <p v-if="payError" role="alert">{{ payError }}</p>
          <small v-else>{{ isOfflineDemo ? '离线演示，不会实际扣款' : '请核对金额，确认后将跳转至支付宝' }}</small>
        </template>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  createWorkOrderAlipayPayment,
  getOrderDetail,
  isOfflineDemo,
} from '../../api'
import { submitAlipayForm } from '../../api/alipayPayment'
import { money, settlementAmount } from './money'

const route = useRoute()
const router = useRouter()
const order = ref<any>(null)
const amount = ref<number | null>(null)
const loading = ref(false)
const fetching = ref(true)
const payError = ref('')

async function load() {
  fetching.value = true
  try {
    const { data } = await getOrderDetail(Number(route.params.id))
    order.value = data.order
    amount.value = settlementAmount(data.order.totalAmount, data.quote?.totalAmount)
  } catch {
    order.value = null
  } finally {
    fetching.value = false
  }
}
onMounted(load)

async function handlePay() {
  if (loading.value) return
  loading.value = true
  payError.value = ''
  try {
    const res: any = await createWorkOrderAlipayPayment(order.value.id)
    if (isOfflineDemo) {
      await router.replace('/h5/order/' + order.value.id)
      return
    }
    submitAlipayForm(res.data.paymentForm)
  } catch {
    payError.value = '支付未能发起，请核对工单状态后重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.spacer { width: 46px; }
.checkout { padding: 32px 20px 24px; text-align: center; color: var(--text-2); font-size: 14px; }
strong { display: block; margin: 8px 0 28px; color: var(--text-1); font-size: 36px; overflow-wrap: anywhere; }
.row { display: flex; justify-content: space-between; gap: 12px; padding: 16px 0; border-top: 1px solid var(--line); }
b { min-width: 0; text-align: right; overflow-wrap: anywhere; font-weight: 500; color: var(--text-1); }
b .el-icon { vertical-align: middle; color: var(--brand); }
.pay { width: 100%; height: 46px; margin: 14px 0; }
p { margin-bottom: 16px; }
[role=alert] { color: #b45309; }
</style>

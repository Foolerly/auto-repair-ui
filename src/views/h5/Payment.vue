<template>
  <div class="h5-page">
    <el-header style="display:flex;align-items:center;background:#fff;border-bottom:1px solid #e6e6e6">
      <el-button text @click="$router.back()"><el-icon><ArrowLeft /></el-icon> 返回</el-button>
      <h4 style="margin-left:8px">付款</h4>
    </el-header>
    <el-main>
      <el-card v-if="order" style="max-width:500px;margin:0 auto;text-align:center">
        <h3>工单号：{{ order.orderNo }}</h3>
        <p style="font-size:32px;font-weight:bold;color:#f56c6c;margin:20px 0">¥{{ amount }}</p>

        <div class="pay-channel">
          <span class="pay-channel-name">支付宝</span>
          <span class="pay-channel-tip">跳转支付宝安全支付</span>
        </div>

        <el-button type="primary" size="large" @click="handlePay" :loading="loading" style="width:100%">
          支付宝支付 ¥{{ amount }}
        </el-button>
      </el-card>
      <el-skeleton v-else :rows="3" animated style="max-width:500px;margin:0 auto" />
    </el-main>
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
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const order = ref<any>(null)
const amount = ref(0)
const loading = ref(false)

onMounted(async () => {
  try {
    const res = await getOrderDetail(Number(route.params.id))
    order.value = res.data.order
    const quote = res.data.quote
    amount.value = order.value.totalAmount || quote?.totalAmount || 0
  } catch { ElMessage.error('加载失败') }
})

const handlePay = async () => {
  loading.value = true
  try {
    const res: any = await createWorkOrderAlipayPayment(order.value.id)
    if (isOfflineDemo) {
      ElMessage.success('支付成功')
      router.replace({ path: '/h5/order/' + order.value.id })
      return
    }
    submitAlipayForm(res.data.paymentForm)
  } catch { /* ignore */ } finally { loading.value = false }
}
</script>

<style scoped>
.h5-page { min-height:100vh; background:#f5f7fa; }
.pay-channel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 14px 16px;
  border: 1px solid #1677ff;
  border-radius: 8px;
  background: #eff6ff;
}
.pay-channel-name { color: #1677ff; font-size: 15px; font-weight: 700; }
.pay-channel-tip { color: var(--text-2); font-size: 12px; }
</style>

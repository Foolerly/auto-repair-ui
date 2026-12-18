<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <button class="h5-back" @click="$router.back()"><el-icon><ArrowLeft /></el-icon>返回</button>
        <span class="h5-header-title">工单详情</span>
        <span style="width:46px"></span>
      </header>
      <main class="h5-card">
      <template v-if="order">
        <el-steps v-if="order.workOrderStatus !== 7" align-center :active="activeStep" finish-status="success" style="margin-bottom:20px">
          <el-step title="接单" />
          <el-step title="诊断" />
          <el-step title="报价" />
          <el-step title="维修" />
          <el-step title="结算" />
          <el-step title="完成" />
        </el-steps>

        <el-descriptions :column="1" label-width="88px" border>
          <el-descriptions-item label="工单号">{{ order.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="order.workOrderStatus === 6 ? 'success' : order.workOrderStatus === 7 ? 'danger' : 'warning'">
              {{ statusTag(order.workOrderStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="故障描述">{{ order.faultDescription || '无' }}</el-descriptions-item>
          <el-descriptions-item label="诊断结果" v-if="order.diagnosis">{{ order.diagnosis }}</el-descriptions-item>
          <el-descriptions-item label="维修内容" v-if="order.repairContent">{{ order.repairContent }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatTime(order.createTime) }}</el-descriptions-item>
          <el-descriptions-item label="总金额">{{ money(amount) }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="order.parts && order.parts.length > 0" style="margin-top:16px">
          <h4>领用配件</h4>
          <el-table :data="order.parts" border size="small">
            <el-table-column prop="partId" label="配件ID" width="80" />
            <el-table-column prop="qty" label="数量" width="80" />
            <el-table-column prop="unitPrice" label="单价" width="100" />
            <el-table-column prop="totalPrice" label="小计" />
          </el-table>
        </div>

        <div v-if="order.workOrderStatus === 2 && quote?.quoteStatus === 0" style="margin-top:16px">
          <el-alert title="您有一份待确认的报价单" type="warning" show-icon :closable="false" />
          <el-button type="warning" style="margin-top:8px" @click="$router.push(`/h5/quote/${order.id}`)">查看报价</el-button>
        </div>

        <div v-if="order.workOrderStatus === 5" style="margin-top:16px;text-align:center">
          <el-button type="primary" class="pay" :disabled="!amount" size="large" @click="$router.push(`/h5/payment/${order.id}`)">{{ amount ? '去付款 ' + money(amount) : '金额待确认，请联系门店' }}</el-button>
        </div>

        <div v-if="order.workOrderStatus === 6" style="margin-top:16px">
          <el-result icon="success" title="工单已完成" sub-title="感谢您的惠顾" />
        </div>
      </template>
        <el-result v-else-if="failed" icon="warning" title="工单加载失败">
          <template #extra><el-button @click="load">重新加载</el-button></template>
        </el-result>
        <el-skeleton v-else :rows="6" animated />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getOrderDetail } from '../../api'

import { money, settlementAmount } from './money'

const route = useRoute()
const order = ref<any>(null)
const quote = ref<any>(null)

const statusMap: Record<number, string> = { 0:'待诊断', 1:'诊断中', 2:'待确认', 3:'待维修', 4:'维修中', 5:'待结算', 6:'已完成', 7:'已取消' }
const statusTag = (s: number) => statusMap[s] || '未知'
const formatTime = (t: string) => t ? new Date(t).toLocaleString('zh-CN') : '-'
const activeStep = computed(() => [0, 1, 2, 3, 3, 4, 6, -1][order.value?.workOrderStatus] ?? 0)

const amount = computed(() => settlementAmount(order.value?.totalAmount, quote.value?.totalAmount))
const failed = ref(false)
async function load() {
  failed.value = false
  try {
    const res = await getOrderDetail(Number(route.params.id))
    order.value = res.data.order
    quote.value = res.data.quote
  } catch { failed.value = true }
}
onMounted(load)
</script>

<style scoped>
main { padding: 16px 12px; }
main :deep(.el-step__title) { font-size: 13px; }
main :deep(.el-descriptions__content) { overflow-wrap: anywhere; }
.pay { width: 100%; height: 46px; }
</style>

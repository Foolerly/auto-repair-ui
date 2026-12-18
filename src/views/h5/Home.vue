<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <div>
          <div class="h5-header-title">汽修管家</div>
        </div>
        <button class="h5-btn-icon" @click="logout"><el-icon :size="18"><SwitchButton /></el-icon></button>
      </header>

      <section class="home-hero">

        <div class="home-greet">
          <p class="home-hello">欢迎回来 · {{ memberLevel }}</p>
          <p class="home-name">{{ customer?.name || '车主' }}</p>
          <p class="home-phone">{{ vehicle ? [vehicle.plateNumber,vehicle.brand,vehicle.model].filter(Boolean).join(' ') : customer?.phone }}</p>
        </div>

      </section>

      <div class="home-actions">
        <div class="home-action" @click="$router.push('/h5/create-order')">
          <span class="home-action-icon teal"><el-icon :size="22"><Plus /></el-icon></span>
          <strong>预约维修</strong>
          <em>提交故障描述</em>
        </div>
        <div class="home-action" @click="$router.push('/h5/vehicles')">
          <span class="home-action-icon blue"><el-icon :size="22"><Van /></el-icon></span>
          <strong>我的车辆</strong>
          <em>车辆档案管理</em>
        </div>
        <div class="home-action" @click="$router.push('/h5/history')">
          <span class="home-action-icon amber"><el-icon :size="22"><Document /></el-icon></span>
          <strong>维修记录</strong>
          <em>历史工单与报价</em>
        </div>
      </div>

      <div class="home-actions">
        <div class="home-action" @click="$router.push('/h5/mall')">
          <span class="home-action-icon teal"><el-icon :size="22"><ShoppingBag /></el-icon></span>
          <strong>配件商城</strong>
          <em>选购配件</em>
        </div>
        <div class="home-action" @click="$router.push('/h5/my-orders')">
          <span class="home-action-icon blue"><el-icon :size="22"><List /></el-icon></span>
          <strong>配件订单</strong>
          <em>我的购买记录</em>
        </div>
        <button type="button" class="home-action" @click="nameInput=customer.name; editing=true">
          <span class="home-action-icon amber"><el-icon :size="22"><User /></el-icon></span>
          <strong>个人中心</strong>
          <em>查看与编辑资料</em>
        </button>
      </div>
      <el-dialog v-model="editing" title="个人中心" width="min(90%,420px)">
        <el-form label-width="76px">
          <el-form-item label="姓名"><el-input v-model="nameInput" maxlength="50" /></el-form-item>
          <el-form-item label="手机号">{{customer?.phone}}</el-form-item>
          <el-form-item label="会员等级">{{memberLevel}}</el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="logout">退出登录</el-button>
          <el-button type="primary" @click="saveProfile">保存资料</el-button>
        </template>
      </el-dialog>

      <section class="home-section">
        <div class="home-section-head">
          <h3>进行中的工单</h3>
          <span @click="$router.push('/h5/history')">全部记录</span>
        </div>

        <div v-if="loading" class="home-empty">加载中...</div>
        <div v-else-if="activeOrders.length === 0" class="home-empty">暂无进行中的工单</div>
        <div v-else class="order-list">
          <div class="order-item" v-for="o in activeOrders" :key="o.id" @click="$router.push(`/h5/order/${o.id}`)">
            <div class="order-top">
              <span class="order-status" :class="'st' + o.workOrderStatus">{{ statusTag(o.workOrderStatus) }}</span>
              <span class="order-no">{{ o.orderNo }}</span>
            </div>
            <p class="order-desc">{{ o.faultDescription || '未填写故障描述' }}</p>
            <div class="order-bottom">
              <span class="order-time">{{ formatTime(o.createTime) }}</span>
              <span v-if="o.totalAmount" class="order-amount">¥{{ Number(o.totalAmount).toLocaleString() }}</span>
            </div>
          </div>
        </div>
      </section>
      <section v-if="featured.length" class="home-section">
        <div class="home-section-head"><h3>常用配件</h3><span @click="$router.push('/h5/mall')">全部配件</span></div>
        <div class="featured">
          <button v-for="p in featured" :key="p.id" @click="$router.push({path:'/h5/mall',query:{q:p.partName}})">
            <PartPhoto :name="p.partName" :image="p.image" />
            <span>{{ p.partName }}</span><b>{{ money(p.price) }}</b>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PartPhoto from '../../components/PartPhoto.vue';
import { money } from './money';
import { getVehicles, getMallParts, clearCustomer, getCustomer, getMyOrders, setCustomer, updateProfile } from '../../api';

const router = useRouter();
const customer = ref(getCustomer());
const activeOrders = ref<any[]>([]);
const loading = ref(true);

const statusMap: Record<number, string> = { 0: '待诊断', 1: '诊断中', 2: '待确认', 3: '待维修', 4: '维修中', 5: '待结算', 6: '已完成', 7: '已取消' };
const memberMap: Record<number, string> = { 0: '普通会员', 1: '银卡会员', 2: '金卡会员', 3: '钻石会员' };
const featured = ref<any[]>([]);
const vehicle = ref<any>();
const memberLevel = computed(() => memberMap[customer.value?.memberLevel] || '普通会员');
const statusTag = (s: number) => statusMap[s] || '未知';
const formatTime = (t: string) => (t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-');

const editing = ref(false);
const nameInput = ref('');
async function saveProfile() {
  if (!nameInput.value.trim()) return ElMessage.warning('请输入姓名');
  const {data} = await updateProfile(nameInput.value.trim());
  customer.value = {...customer.value, name: data.name};
  setCustomer(customer.value);
  editing.value=false;
  ElMessage.success('资料已更新');
}

const logout = () => {
  clearCustomer();
  router.push('/h5/login');
};

onMounted(async () => {
  if (!customer.value) {
    router.push('/h5/login');
    return;
  }
  getVehicles(customer.value.customerId).then(r => vehicle.value = r.data?.[0]).catch(() => {});
  getMallParts().then(r => featured.value = r.data.filter((p: any) => p.stockQty > 0).slice(0, 3)).catch(() => {});
  try {
    const res = await getMyOrders();
    const orders = res.data || [];
    activeOrders.value = orders.filter((o: any) => o.workOrderStatus !== 6 && o.workOrderStatus !== 7);
  } catch {
    // 请求失败时保留空列表
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.home-hero {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 14px 14px 0;
  padding: 18px 16px;
  background: #032b30 url('/images/garage.png') center / cover;
  aspect-ratio: 3;
  border-radius: 14px;
  color: white;
}
.home-greet { width: 47%; }
.home-greet p,.featured span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.home-hello,.home-phone { font-size: 12px; color: #c1eee8; }
.home-name { font-size: 21px; font-weight: 700; margin: 4px 0; }
.featured { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; padding: 0; }
.featured button { border-radius: 12px; padding: 8px 4px; background:white; border:none; cursor:pointer; min-width:0; }
.featured .part-photo { width: 80%; margin: auto; }
.featured span { display:block; margin: 8px 0 4px; }
.featured b { color:#cf4c24; }
.home-actions {
  display: flex;
  gap: 10px;
  margin: 14px 14px 0;
}
.home-action {
  min-width: 0;
  font: inherit;
  color: inherit;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 8px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
}
.home-action-icon {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  margin-bottom: 10px;
}
.home-action-icon.teal { background: #d7f1ee; color: #0d9488; }
.home-action-icon.blue { background: #dbeafe; color: #2563eb; }
.home-action-icon.amber { background: #fef3c7; color: #d97706; }
.home-action strong { font-size: 14px; }
.home-action em { font-style: normal; font-size: 11px; color: var(--text-2); margin-top: 3px; }

.home-section { margin: 22px 14px 30px; }
.home-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.home-section-head h3 { font-size: 16px; font-weight: 700; }
.home-section-head span { font-size: 12px; color: var(--brand); cursor: pointer; }
.home-empty {
  padding: 34px 0;
  text-align: center;
  color: var(--text-2);
  font-size: 13px;
  background: #fff;
  border: 1px dashed var(--line);
  border-radius: 10px;
}

.order-item {
  padding: 14px;
  margin-bottom: 10px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
}
.order-top { display: flex; align-items: center; gap: 8px; }
.order-status {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}
.order-status.st0 { background: #f1f5f9; color: #475569; }
.order-status.st1 { background: #dbeafe; color: #1d4ed8; }
.order-status.st2 { background: #fef3c7; color: #b45309; }
.order-status.st3 { background: #ede9fe; color: #6d28d9; }
.order-status.st4 { background: #cffafe; color: #0e7490; }
.order-status.st5 { background: #ffedd5; color: #c2410c; }
.order-status.st6 { background: #dcfce7; color: #15803d; }
.order-status.st7 { background: #e2e8f0; color: #64748b; }
.order-no { font-size: 12px; color: var(--text-2); }
.order-desc {
  font-size: 14px;
  color: var(--text-1);
  margin: 10px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.order-bottom { display: flex; align-items: center; justify-content: space-between; }
.order-time { font-size: 12px; color: var(--text-2); }
.order-amount { font-size: 15px; font-weight: 700; color: var(--brand); }
</style>

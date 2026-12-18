<template>
  <div class="h5-page">
    <div class="h5-shell">
      <header class="h5-header">
        <button class="h5-back" @click="$router.back()"><el-icon><ArrowLeft /></el-icon>返回</button>
        <span class="h5-header-title">配件商城</span>
        <button class="h5-btn-icon" @click="cartVisible = true" aria-label="购物车">
          <el-icon :size="18"><ShoppingCart /></el-icon>
          <span v-if="cart.count" class="cart-badge">{{ cart.count }}</span>
        </button>
      </header>

      <section class="fit-panel">
        <el-select v-if="cars.length" v-model="carId" placeholder="选择我的车辆" clearable @change="chooseCar">
          <el-option v-for="car in cars" :key="car.id" :label="carLabel(car)" :value="car.id" />
        </el-select>
        <el-select v-model="modelId" placeholder="选择车型、年款和排量" clearable filterable @change="onlyFit = false">
          <el-option v-for="m in models" :key="m.id" :label="modelLabel(m)" :value="m.id" />
        </el-select>
        <small v-if="carId && !modelId">无法唯一匹配，请手动选择车型</small>
        <div class="fit-line">
          <span>{{ modelId ? '请核对年款和排量' : '未选择车型，展示全部' }}</span>
          <el-checkbox v-model="onlyFit" :disabled="!modelId">仅看适配</el-checkbox>
        </div>
      </section>
      <div class="mall-search">
        <el-input v-model="keyword" placeholder="搜索配件名称或规格" clearable :prefix-icon="Search" @change="loadParts" />
      </div>
      <div class="mall-cats">
        <button :class="{ active: categoryId === null }" @click="pickCategory(null)">全部</button>
        <button v-for="c in categories" :key="c.id" :class="{ active: categoryId === c.id }" @click="pickCategory(c.id)">{{ c.categoryName }}</button>
      </div>

      <div v-if="loading" class="mall-empty">加载中...</div>
      <div v-else-if="failed" class="mall-empty"><p>配件加载失败</p><el-button @click="loadParts">重新加载</el-button></div>
      <div v-else-if="visibleParts.length === 0" class="mall-empty">
        <p>{{ onlyFit ? '未找到已登记适配的配件' : '没有找到配件' }}</p>
        <el-button v-if="onlyFit" @click="onlyFit = false">取消适配筛选</el-button>
      </div>
      <div v-else class="mall-list">
        <div class="mall-item" v-for="p in visibleParts" :key="p.id">
          <button class="product" @click="selected = p">
            <PartPhoto :name="p.partName" :image="p.image" class="cover" />
            <strong>{{ p.partName }}</strong>
            <small v-if="modelId" :class="fitLabel(p, modelId) === '适配' ? 'fits' : 'check'">{{ fitLabel(p, modelId) }}</small>
            <small>{{ [p.spec, p.unit].filter(Boolean).join(' · ') }}</small>
          </button>
          <div class="buy">
            <b>{{ money(p.price) }}</b>
            <el-button type="primary" circle :disabled="!remaining(p)" :aria-label="'加入购物车 ' + p.partName" @click="addToCart(p)">
              <el-icon><Plus /></el-icon>
            </el-button>
          </div>
          <small :class="{ sold: !p.stockQty }">{{ p.stockQty > 0 ? '库存 ' + p.stockQty : '已售罄' }}</small>
        </div>
      </div>

      <el-dialog :model-value="!!selected" title="配件详情" width="min(90%,420px)" @close="selected = null">
        <template v-if="selected">
          <PartPhoto :name="selected.partName" :image="selected.image" class="zoom" />
          <h3>{{ selected.partName }}</h3>
          <p>{{ selected.spec }} · 库存 {{ selected.stockQty }}{{ selected.unit }}</p>
          <p class="models">适配车型 · {{ fitNames(selected, models) }}</p>
          <small>图片仅供参考，购买前请核对规格和适配车型</small>
          <div class="buy">
            <b>{{ money(selected.price) }}</b>
            <el-input-number v-if="remaining(selected)" v-model="selected._qty" :min="1" :max="remaining(selected)" :precision="0" size="small" />
          </div>
          <el-button type="primary" class="add" :disabled="!remaining(selected)" @click="addToCart(selected, selected._qty)">
            {{ !selected.stockQty ? '已售罄' : remaining(selected) ? '加入购物车' : '已达库存上限' }}
          </el-button>
        </template>
      </el-dialog>
      <el-drawer v-model="cartVisible" title="购物车" size="88%">
        <div v-if="cart.items.length === 0" class="mall-empty">购物车是空的</div>
        <template v-else>
          <div class="cart-item" v-for="i in cart.items" :key="i.partId">
            <PartPhoto :name="i.partName" :image="i.image" />
            <div class="cart-main">
              <div class="cart-name">{{ i.partName }}</div>
              <div class="cart-sub">{{ money(i.unitPrice) }} × {{ i.qty }}</div>
            </div>
            <el-button size="small" type="danger" text @click="cart.remove(i.partId)">删除</el-button>
          </div>
          <el-input v-model="remark" placeholder="备注（可选）" style="margin-top:12px" />
          <div class="cart-total">合计：{{ money(cart.totalPrice) }}</div>
        </template>
        <template #footer>
          <el-button @click="cartVisible = false">继续选购</el-button>
          <el-button type="primary" :disabled="cart.items.length === 0" :loading="submitting" @click="checkout">提交订单</el-button>
        </template>
      </el-drawer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { getMallModels, getCustomer, getVehicles, getMallParts, getMallCategories, createClientSalesOrder } from '../../api';
import { useMallCartStore } from '../../stores/mallCart';

import PartPhoto from '../../components/PartPhoto.vue';
import { money } from './money';

import { carLabel, matchCar, fitLabel, fitNames, fitFirst, modelLabel, type Model } from '../../fitment';

const models = ref<Model[]>([]);
const cars = ref<any[]>([]);
const carId = ref<number | null>(null);
const modelId = ref<number | null>(null);
const onlyFit = ref(false);
function chooseCar() {
  modelId.value = matchCar(cars.value.find(c => c.id === carId.value), models.value);
  onlyFit.value = false;
}
async function loadFitment() {
  const customerId = getCustomer()?.customerId;
  const [catalog, garage] = await Promise.allSettled([
    getMallModels(), customerId ? getVehicles(customerId) : Promise.resolve({ data: [] }),
  ]);
  if (catalog.status === 'fulfilled') models.value = catalog.value.data || [];
  if (garage.status === 'fulfilled') cars.value = garage.value.data || [];
  if (cars.value.length === 1 && !modelId.value) {
    carId.value = cars.value[0].id;
    chooseCar();
  }
}

const selected = ref<any>(null);
const router = useRouter();
const cart = useMallCartStore();
const parts = ref<any[]>([]);
const visibleParts = computed(() => onlyFit.value && modelId.value
  ? parts.value.filter(p => fitLabel(p, modelId.value) === '适配')
  : fitFirst(parts.value, modelId.value));
const categories = ref<any[]>([]);
const categoryId = ref<number | null>(null);
const keyword = ref(String(useRoute().query.q || ''));
const loading = ref(true);
const failed = ref(false);
let sequence = 0;
const cartVisible = ref(false);
const submitting = ref(false);
const remark = ref('');

async function loadParts() {
  const current = ++sequence;
  failed.value = false;
  loading.value = true;
  try {
    const params: any = {};
    if (categoryId.value != null) params.categoryId = categoryId.value;
    if (keyword.value) params.keyword = keyword.value;
    const res: any = await getMallParts(params);
    if (current !== sequence) return;
    parts.value = (res.data || []).map((p: any) => ({ ...p, _qty: 1 }));
  } catch {
    if (current === sequence) failed.value = true;
  } finally {
    if (current === sequence) loading.value = false;
  }
}

function pickCategory(id: number | null) {
  categoryId.value = id;
  loadParts();
}

function remaining(p: any) {
  return Math.max(0, p.stockQty - (cart.items.find(i => i.partId === p.id)?.qty ?? 0));
}

function addToCart(p: any, qty = 1) {
  if (!qty || qty > remaining(p)) return;
  selected.value = null;
  cart.add({ partId: p.id, partName: p.partName, unitPrice: p.price, image: p.image, qty });
  ElMessage.success('已加入购物车');
}

async function checkout() {
  if (submitting.value || cart.items.length === 0) return;
  submitting.value = true;
  try {
    // 只提交配件与数量，单价由服务端按客户类型解析
    await createClientSalesOrder({
      remark: remark.value,
      items: cart.items.map(i => ({ partId: i.partId, qty: i.qty })),
    });
    ElMessage.success('下单成功，请继续付款');
    cart.clear();
    remark.value = '';
    cartVisible.value = false;
    router.push('/h5/my-orders');
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  loadFitment();
  try {
    const res: any = await getMallCategories();
    categories.value = res.data || [];
  } catch {
    // 分类加载失败不影响商品列表
  }
  loadParts();
});
</script>

<style scoped>
.fit-panel { margin: 12px 14px 0; background: white; border-radius: 12px; padding: 12px 12px 4px; display: grid; gap: 6px; }
.fit-line { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-2); }
.product .fits { color: var(--brand-dark); }
.product .check { color: #a44a13; }
.models { margin: 6px 0; max-height: 80px; overflow: auto; }
.h5-btn-icon { position: relative; }
.cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 16px;
  height: 16px;
  line-height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: #f56c6c;
  color: #fff;
  font-size: 10px;
  text-align: center;
}

.mall-search { margin: 12px 14px 0; }
.mall-cats { display: flex; gap: 8px; overflow-x: auto; padding: 12px 14px 0; }
.mall-cats button {
  flex: none;
  padding: 6px 14px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: #fff;
  color: var(--text-2);
  font-size: 13px;
}
.mall-cats button.active { background: var(--brand); border-color: var(--brand); color: #fff; }

.mall-list { padding: 14px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
.mall-item { display: flex; flex-direction: column; background: white; padding: 12px; border-radius: 14px; box-shadow: 0 2px 10px #14394809; }
.product { background: none; border: none; text-align: left; cursor: pointer; color: var(--text-1); margin-bottom: auto; }
.cover { width: 86%; margin: 4px auto 14px; }
.product strong, .product small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.product strong { font-size: 15px; }
small { color: var(--text-2); font-size: 12px; line-height: 1.8; }
.buy { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; flex-wrap: wrap; gap: 4px; }
.sold { color: #99420d; font-weight: 600; }
.buy b { font-size: 17px; color: #cf4c24; }
.zoom { width: min(72%, 28vh); margin: 0 auto 16px; }
.add { width: 100%; margin-top: 16px; height: 42px; }
.cart-main { flex: 1; overflow-wrap: anywhere; }
.mall-empty {
  margin: 60px 24px;
  padding: 36px 20px;
  text-align: center;
  color: var(--text-2);
  font-size: 13px;
  background: #fff;
  border: 1px dashed var(--line);
  border-radius: 10px;
}
.mall-empty p { margin-bottom: 16px; }

.cart-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.cart-name { font-size: 14px; font-weight: 600; }
.cart-sub { font-size: 12px; color: var(--text-2); margin-top: 4px; }
.cart-total { margin-top: 16px; text-align: right; font-size: 16px; font-weight: 700; color: #f56c6c; }
</style>

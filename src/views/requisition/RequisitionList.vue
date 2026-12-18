<template>
  <div>
    <el-form :inline="true" :model="search">
      <el-form-item>
        <el-select v-model="search.status" placeholder="状态" clearable>
          <el-option label="待出库" :value="0" /><el-option label="已出库" :value="1" /><el-option label="已退料" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" @click="fetchData">搜索</el-button></el-form-item>
      <el-form-item><el-button type="success" @click="openDialog()">新增领料单</el-button></el-form-item>
    </el-form>

    <el-table :data="tableData" border stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="requisitionNo" label="领料单号" width="180" />
      <el-table-column prop="workOrderId" label="工单ID" width="80" />
      <el-table-column prop="technicianId" label="技师ID" width="80" />
      <el-table-column label="状态" width="90">
        <template #default="{row}">{{ ['待出库','已出库','已退料'][row.status] }}</template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" show-overflow-tooltip />
      <el-table-column prop="createTime" label="创建时间" width="170" />
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{row}">
          <el-button size="small" @click="openDetail(row)">明细</el-button>
          <el-button v-if="row.status===0" size="small" type="success" @click="handleOut(row.id)">出库</el-button>
          <el-button v-if="row.status===1" size="small" type="warning" @click="handleReturn(row.id)">退料</el-button>
          <el-button v-if="row.status===0" size="small" type="danger" @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination style="margin-top:16px" background layout="total,prev,pager,next"
      :total="total" v-model:page-size="search.size" v-model:current-page="search.page" @change="fetchData" />

    <el-dialog title="新增领料单" v-model="dialogVisible" width="700px">
      <el-form label-width="70px">
        <el-form-item label="维修工单" required>
          <el-select v-model="form.workOrderId" filterable placeholder="选择维修中的工单" @change="selectOrder">
            <el-option v-for="o in orders" :key="o.id" :label="o.orderNo+' · '+o.faultDescription" :value="o.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.workOrderId" label="维修车辆">
          <div>{{ carLabel(car) || '车辆信息待确认' }} · {{ selectedModelId ? modelName(selectedModelId) : '请核对车型、年款和排量' }}</div>
        </el-form-item>
        <el-row :gutter="8" style="margin-bottom:8px">
          <el-col :span="9"><el-select v-model="selectedPartId" placeholder="选择配件" filterable><el-option v-for="p in fitFirst(options, selectedModelId)" :key="p.id" :label="p.partName + ' · ' + fitLabel(p, selectedModelId)" :value="p.id" /></el-select></el-col>
          <el-col :span="7"><el-select v-model="selectedModelId" :disabled="!!form.items.length || !options.length" placeholder="核对车型" clearable filterable><el-option v-for="m in models" :key="m.id" :label="modelLabel(m)" :value="m.id" /></el-select></el-col>
          <el-col :span="4"><el-input-number style="width:100%" v-model="selectedQty" :min="1" /></el-col>
          <el-col :span="4"><el-button type="primary" @click="addItem">添加</el-button></el-col>
        </el-row>
        <el-alert v-if="selectedPartId && selectionFit !== '适配'" :title="selectionFit + '，请核对配件规格后再添加'" type="warning" :closable="false" />
        <el-table :data="form.items" border size="small">
          <el-table-column label="配件" width="180"><template #default="{row}">{{ partName(row.partId) }}</template></el-table-column>
          <el-table-column label="车型" width="180"><template #default="{row}">{{ modelName(row.vehicleModelId) }}</template></el-table-column>
          <el-table-column label="适配" width="100"><template #default="{row}">{{ fitLabel(options.find(p => p.id === row.partId), row.vehicleModelId) }}</template></el-table-column>
          <el-table-column prop="qty" label="数量" width="70" />
          <el-table-column label="操作"><template #default="{ $index }"><el-button size="small" type="danger" @click="form.items.splice($index,1)">删除</el-button></template></el-table-column>
        </el-table>
        <el-form-item label="备注" style="margin-top:12px"><el-input v-model="form.remark" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog title="领料明细" v-model="detailVisible" width="560px">
      <el-table :data="detailItems" border size="small">
        <el-table-column label="配件" width="200"><template #default="{row}">{{ partName(row.partId) }}</template></el-table-column>
        <el-table-column label="车型" width="200"><template #default="{row}">{{ modelName(row.vehicleModelId) }}</template></el-table-column>
        <el-table-column prop="qty" label="数量" />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import request from '../../api';

import { modelLabel, carLabel, fitFirst, fitLabel, matchCar } from '../../fitment';

const car = ref();
const search = reactive<any>({ page: 1, size: 10, status: null });
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
const dialogVisible = ref(false);
const detailVisible = ref(false);
const detailItems = ref<any[]>([]);
const form = reactive<any>({ items: [], remark: '' });
const partList = ref<any[]>([]);
const models = ref<any[]>([]);
const selectedPartId = ref<number | null>(null);
const selectedModelId = ref<number | null>(null);
const selectedQty = ref(1);

function partName(id: number) { return partList.value.find(p => p.id === id)?.partName || ('配件#' + id); }
function modelName(id: number) { if (!id) return '-'; return models.value.find(m => m.id === id) ? modelLabel(models.value.find(m => m.id === id)) : ('车型#' + id); }

async function fetchBase() {
  const [p, m] = await Promise.all([request.get('/api/part/with-models'), request.get('/api/vehicle-model/all')]);
  partList.value = p.data || [];
  models.value = m.data || [];
}

async function fetchData() {
  loading.value = true;
  const params: any = { page: search.page, size: search.size };
  if (search.status !== null && search.status !== '') params.status = search.status;
  const res = await request.get('/api/requisition', { params });
  tableData.value = res.data.records;
  total.value = res.data.total;
  loading.value = false;
}

const orders=ref<any[]>([]);
const options=ref<any[]>([]);
const selectionFit = computed(() => fitLabel(options.value.find(p => p.id === selectedPartId.value), selectedModelId.value));
async function selectOrder(id:number) {
  selectedModelId.value = null;
  car.value = null;
  selectedQty.value = 1;
  selectedPartId.value=null;
  form.items=[];
  options.value=[];
  const {data}=await request.get('/api/work-order/'+id);
  if (id!==form.workOrderId) return;
  car.value = data.vehicleSummary;
  selectedModelId.value = matchCar(car.value, models.value);
  options.value=partList.value.filter(p=>data.parts?.some((line:any)=>line.partId===p.id));
  if(!options.value.length) ElMessage.info('该工单未登记领用配件');
}
async function openDialog() {
  await fetchBase();
  orders.value=(await request.get('/api/work-order',{params:{status:4,size:500}})).data.records;
  options.value=[];
  Object.assign(form, { workOrderId:null, items: [], remark: '' });
  selectedPartId.value = null; selectedModelId.value = null; selectedQty.value = 1;
  dialogVisible.value = true;
}

async function addItem() {
  if (!selectedPartId.value) { ElMessage.warning('请选择配件'); return; }
  if (selectionFit.value !== '适配') {
    const confirmed = await ElMessageBox.confirm(selectionFit.value + '，已核对实车与配件规格？', '领料确认',
      { confirmButtonText: '已核对，添加', cancelButtonText: '返回检查', type: 'warning' }).catch(() => false);
    if (!confirmed) return;
  }
  form.items.push({ partId: selectedPartId.value, vehicleModelId: selectedModelId.value, qty: selectedQty.value });
  selectedPartId.value = null; selectedQty.value = 1;
}

async function handleSave() {
  if (form.items.length === 0) { ElMessage.warning('请添加领料明细'); return; }
  await request.post('/api/requisition', { ...form });
  ElMessage.success('领料单已创建');
  dialogVisible.value = false;
  fetchData();
}

async function openDetail(row: any) {
  const res = await request.get(`/api/requisition/${row.id}`);
  detailItems.value = res.data?.items || [];
  detailVisible.value = true;
}

async function handleOut(id: number) {
  await ElMessageBox.confirm('确认出库？库存不足的配件将自动生成采购申请。', '提示', { type: 'info' });
  await request.put(`/api/requisition/${id}/out`);
  ElMessage.success('已出库');
  fetchData();
}

async function handleReturn(id: number) {
  await ElMessageBox.confirm('确认退料？配件将退回库存。', '提示', { type: 'warning' });
  await request.put(`/api/requisition/${id}/return`);
  ElMessage.success('已退料');
  fetchData();
}

async function handleDelete(id: number) {
  await ElMessageBox.confirm('确定删除？', '提示', { type: 'warning' });
  await request.delete(`/api/requisition/${id}`);
  ElMessage.success('删除成功');
  fetchData();
}

onMounted(() => { fetchBase(); fetchData(); });
</script>
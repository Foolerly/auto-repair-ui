<template>
  <div>
    <el-form :inline="true" :model="search">
      <el-form-item>
        <el-select v-model="search.status" placeholder="工单状态" clearable>
          <el-option label="待诊断" :value="0" /><el-option label="诊断中" :value="1" /><el-option label="待确认" :value="2" /><el-option label="待维修" :value="3" /><el-option label="维修中" :value="4" /><el-option label="待结算" :value="5" /><el-option label="已完成" :value="6" /><el-option label="已取消" :value="7" />
        </el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" @click="fetchData">搜索</el-button></el-form-item>
      <el-form-item v-if="isTech"><el-switch v-model="mine" active-text="只看我的工单" @change="search.page=1; fetchData()" /></el-form-item>
      <el-form-item v-if="!isTech"><el-button type="success" @click="openDialog()">新增工单</el-button></el-form-item>
    </el-form>

    <el-table :data="tableData" border stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="orderNo" label="工单号" width="180" />
      <el-table-column prop="customerId" label="客户ID" width="70" />
      <el-table-column prop="vehicleId" label="车辆ID" width="70" />
      <el-table-column label="接单技师" width="110"><template #default="{row}">{{ technicians.find(t=>t.id===row.technicianId)?.name || (row.technicianId ? '#'+row.technicianId : '待接单') }}</template></el-table-column>
      <el-table-column prop="diagnosis" label="诊断结果" width="160" show-overflow-tooltip />
      <el-table-column prop="faultDescription" label="故障描述" width="180" show-overflow-tooltip />
      <el-table-column prop="workOrderStatus" label="状态" width="80">
        <template #default="{row}">{{ ['待诊断','诊断中','待确认','待维修','维修中','待结算','已完成','已取消'][row.workOrderStatus] }}</template>
      </el-table-column>
      <el-table-column prop="laborFee" label="工时费" width="80" />
      <el-table-column prop="totalAmount" label="总金额" width="90" />
      <el-table-column label="操作" width="350" fixed="right">
        <template #default="{row}">
          <el-button v-if="row.workOrderStatus<5 && (!isTech || row.technicianId === user.userInfo?.id)" size="small" @click="openDialog(row)">{{row.workOrderStatus>=2 ? (canRepair ? '维修记录' : '查看记录') : '编辑'}}</el-button>
          <el-button size="small" v-if="row.workOrderStatus<=1 && (isTech || manager)" type="success" @click="diagnose(row)">{{row.workOrderStatus===0 ? '接单诊断' : '修改诊断'}}</el-button>
          <el-button size="small" v-if="row.workOrderStatus===1 && !isTech" type="warning" @click="openQuoteDialog(row)">创建报价</el-button>
          <el-tag v-if="row.workOrderStatus===2" style="margin-left:8px">等待客户确认</el-tag>
          <el-button size="small" v-if="row.workOrderStatus===3 && (isTech || manager)" type="success" @click="updateStatus(row.id,4)">开始维修</el-button>
          <el-button size="small" v-if="row.workOrderStatus===4 && (isTech || manager)" type="warning" @click="updateStatus(row.id,5)">待结算</el-button>
          <el-button size="small" v-if="row.workOrderStatus===5 && user.hasPermission('payment:manage')" type="success" @click="handleComplete(row)">现金收款</el-button>
          <el-button size="small" v-if="!isTech && ![6,7].includes(row.workOrderStatus)" type="danger" @click="handleCancel(row.id)">取消</el-button>
          <el-button size="small" v-if="!isTech && row.workOrderStatus===7" type="danger" @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination style="margin-top:16px" background layout="total,prev,pager,next"
      :total="total" v-model:page-size="search.size" v-model:current-page="search.page" @change="fetchData" />

    <el-dialog :title="isEdit?'编辑工单':'新增工单'" v-model="dialogVisible" width="700px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="工单号">
          <el-input :model-value="form.orderNo" disabled placeholder="保存后自动生成" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="8"><el-form-item label="客户" required>
            <el-select v-model="form.customerId" filterable :disabled="isEdit" @change="onCustomerChange">
              <el-option v-for="u in customers" :key="u.id" :value="u.id" :label="u.name+' '+(u.phone||'')" />
            </el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="车辆" required>
            <el-select v-model="form.vehicleId" filterable :disabled="isEdit || !form.customerId">
              <el-option v-for="car in vehicles.filter(x=>x.customerId===form.customerId)" :key="car.id" :value="car.id" :label="car.plateNumber" />
            </el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="技师">
            <el-select v-model="form.technicianId" :disabled="isTech || form.workOrderStatus!==0" placeholder="待接单">
              <el-option v-for="t in technicians" :key="t.id" :value="t.id" :label="t.name" />
            </el-select></el-form-item></el-col>
        </el-row>
        <el-form-item label="故障描述"><el-input v-model="form.faultDescription" :disabled="locked" type="textarea" :rows="2" /></el-form-item>
        <el-form-item v-if="isEdit" label="维修内容"><el-input v-model="form.repairContent" :disabled="!canRepair" type="textarea" :rows="2" /></el-form-item>
        <el-row :gutter="12">
          <el-col :span="8"><el-form-item label="工时费"><el-input-number v-model="form.laborFee" :min="0" :disabled="locked" :precision="2" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="总金额"><el-input-number :model-value="computedTotal" :precision="2" disabled /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="状态">
            <el-select v-model="form.workOrderStatus" disabled>
              <el-option label="待诊断" :value="0" /><el-option label="诊断中" :value="1" /><el-option label="待确认" :value="2" /><el-option label="待维修" :value="3" /><el-option label="维修中" :value="4" /><el-option label="待结算" :value="5" /><el-option label="已完成" :value="6" /><el-option label="已取消" :value="7" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
        <el-form-item label="备注"><el-input v-model="form.remark" :disabled="locked && !canRepair" /></el-form-item>

        <el-divider>领用配件</el-divider>
        <el-form-item v-if="form.vehicleId" label="车型核对">
          <span>{{ carLabel(currentCar) }}</span>
          <el-select v-model="modelId" style="width:250px;margin-left:8px" placeholder="请选择车型、年款和排量" filterable clearable>
            <el-option v-for="m in models" :key="m.id" :value="m.id" :label="modelLabel(m)" />
          </el-select>
        </el-form-item>
        <el-row v-if="!locked" :gutter="8" style="margin-bottom:8px">
          <el-col :span="10">
            <el-select v-model="selectedPartId" placeholder="选择配件" filterable @change="onPartChange">
              <el-option v-for="p in fitFirst(partList, modelId)" :key="p.id" :label="p.partName + ' · ' + fitLabel(p, modelId) + ' (库存:' + p.stockQty + ')'" :value="p.id" />
            </el-select>
          </el-col>
          <el-col :span="6">
            <el-input-number v-model="selectedPartQty" :min="1" placeholder="数量" />
          </el-col>
          <el-col :span="4">
            <el-button type="primary" @click="addPart">添加</el-button>
          </el-col>
        </el-row>
        <el-table :data="form.parts" border size="small" v-if="form.parts.length>0">
          <el-table-column prop="partId" label="配件ID" width="70" />
          <el-table-column label="配件名称" width="160"><template #default="{row}">{{ getPartName(row.partId) }}
            <small style="display:block;color:var(--text-2)">{{ fitLabel(partList.find(p => p.id === row.partId), modelId) }}</small></template></el-table-column>
          <el-table-column prop="unitPrice" label="单价" width="80" />
          <el-table-column prop="qty" label="数量" width="60" />
          <el-table-column prop="totalPrice" label="小计" width="80" />
          <el-table-column v-if="!locked" label="操作"><template #default="{ $index }"><el-button size="small" type="danger" @click="form.parts.splice($index,1)">删除</el-button></template></el-table-column>
        </el-table>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button v-if="!locked || canRepair" type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog title="创建报价单" v-model="quoteDialogVisible" width="520px">
      <p>金额取自已保存的工单。发送后锁定费用与配件，客户拒绝后可重新编辑。</p>
      <el-form :model="quoteForm" label-width="90px">
        <el-form-item label="工时费"><el-input-number v-model="quoteForm.laborFee" disabled :precision="2" :min="0" /></el-form-item>
        <el-form-item label="配件费"><el-input-number v-model="quoteForm.partsFee" disabled :precision="2" :min="0" /></el-form-item>
        <el-form-item label="总金额"><el-input-number v-model="quoteForm.totalAmount" :precision="2" :min="0" disabled /></el-form-item>
        <el-form-item label="备注"><el-input v-model="quoteForm.remark" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="quoteDialogVisible=false">取消</el-button>
        <el-button type="primary" @click="handleCreateQuote">创建报价</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { watch, ref, reactive, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import request from '../../api';

import { useUserStore } from '../../stores/user';
import { modelLabel, carLabel, fitFirst, fitLabel, matchCar } from '../../fitment';
const user = useUserStore();
const manager = user.hasRole('ROLE_ADMIN');
const canRepair = manager || user.hasRole('ROLE_TECHNICIAN');
const isTech = user.hasRole('ROLE_TECHNICIAN') && !manager && !user.hasRole('ROLE_RECEPTION');
const mine = ref(false);
const customers = ref<any[]>([]);
const vehicles = ref<any[]>([]);
const technicians = ref<any[]>([]);

interface PartItem { partId: number; qty: number; unitPrice: number; totalPrice: number; }

const search = reactive<any>({ page: 1, size: 10, status: null });
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
const dialogVisible = ref(false);
const isEdit = ref(false);
const form = reactive<any>({ orderNo:'', customerId:null, vehicleId:null, technicianId:null, faultDescription:'', repairContent:'', workOrderStatus:0, laborFee:0, totalAmount:0, remark:'', parts: [] as PartItem[] });
const partList = ref<any[]>([]);
const models = ref<any[]>([]);
const modelId = ref<number | null>(null);
const currentCar = computed(() => vehicles.value.find(v => v.id === form.vehicleId) || form.vehicleSummary);
watch([currentCar, models], () => { modelId.value = matchCar(currentCar.value, models.value); });
const selectedPartId = ref<number | null>(null);
const selectedPartQty = ref(1);
const quoteDialogVisible = ref(false);
const quoteForm = reactive<any>({ workOrderId: null, laborFee: 0, partsFee: 0, totalAmount: 0, remark: '' });

const locked = computed(() => isTech || form.workOrderStatus >= 2);
const computedTotal = computed(() => Number(form.laborFee || 0) + form.parts.reduce((sum:number,p:PartItem)=>sum+Number(p.totalPrice),0));

async function diagnose(row: any) {
  const input = await ElMessageBox.prompt(row.faultDescription, '接单与故障诊断', {
    inputType:'textarea', inputValue:row.diagnosis || '', confirmButtonText:'保存诊断',
    inputValidator: text => !!text?.trim() && text.length<=1000 || '请填写 1 至 1000 字的诊断结果',
  }).catch(() => null);
  if (!input) return;
  await request.put('/api/work-order/diagnose/' + row.id, { diagnosis: input.value });
  ElMessage.success('诊断已保存');
  await fetchData();
}

function getPartName(partId: number) {
  const p = partList.value.find((x: any) => x.id === partId);
  return p ? p.partName : '';
}

async function fetchPartList() {
  const [res, catalog] = await Promise.all([request.get('/api/part/with-models'), request.get('/api/vehicle-model/all')]);
  models.value = catalog.data || [];
  partList.value = res.data || [];
}

async function resolvePartPrice(partId: number, customerId: number | null) {
  const params: any = { partId };
  if (customerId != null) params.customerId = customerId;
  const res: any = await request.get('/api/part/resolve-price', { params });
  return Number(res.data) || 0;
}

let pendingPartPrice = 0;

async function onPartChange(id: number) {
  if (!id) return;
  pendingPartPrice = await resolvePartPrice(id, form.customerId);
}

function onCustomerChange() {
  form.vehicleId=null;
  form.parts=[];
  if (selectedPartId.value) onPartChange(selectedPartId.value);
}

async function addPart() {
  if (!selectedPartId.value) return;
  const part = partList.value.find((p: any) => p.id === selectedPartId.value);
  if (!part) return;
  const price = pendingPartPrice > 0 ? pendingPartPrice : await resolvePartPrice(part.id, form.customerId);
  const qty = selectedPartQty.value;
  form.parts.push({ partId: part.id, qty, unitPrice: price, totalPrice: price * qty });
  selectedPartId.value = null;
  selectedPartQty.value = 1;
  pendingPartPrice = 0;
}

async function fetchData() {
  loading.value = true;
  const params: any = { page: search.page, size: search.size };
  if (search.status !== null && search.status !== '') params.status = search.status;
  if (mine.value) params.technicianId=user.userInfo.id;
  const res = await request.get('/api/work-order', { params });
  tableData.value = res.data.records;
  total.value = res.data.total;
  loading.value = false;
}

async function updateStatus(id: number, status: number) {
  await request.put(`/api/work-order/status/${id}?status=${status}`);
  ElMessage.success('状态已更新');
  fetchData();
}

async function handleComplete(row: any) {
  try {
    await ElMessageBox.confirm('确认已收到现金 ¥' + Number(row.totalAmount).toFixed(2) + '？其他方式请前往收款管理。', '工单收款');
    await request.post('/api/payment', {
      workOrderId: row.id,
      amount: row.totalAmount,
      paymentMethod: 1,
    });
    ElMessage.success('收款成功，工单已完成');
    fetchData();
  } catch {
    // 用户取消
  }
}

async function handleCancel(id: number) {
  await ElMessageBox.confirm('确定取消该工单？已领用的配件将退回库存。', '提示', { type: 'warning' });
  await updateStatus(id, 7);
}

async function openDialog(row?: any) {
  selectedPartId.value=null;
  pendingPartPrice=0;
  form.vehicleSummary = null;
  modelId.value = null;
  isEdit.value = !!row;
  if (row) {
    const res = await request.get(`/api/work-order/${row.id}`);
    Object.assign(form, { ...res.data, parts: res.data?.parts ? [...res.data.parts] : [] });
  } else {
    Object.assign(form, { id:undefined, orderNo:'', customerId:null, vehicleId:null, technicianId:null, faultDescription:'', repairContent:'', workOrderStatus:0, laborFee:0, totalAmount:0, remark:'', parts: [] });
  }
  modelId.value = matchCar(currentCar.value, models.value);
  dialogVisible.value = true;
}

async function handleSave() {
  if (!form.customerId || !form.vehicleId || !form.faultDescription?.trim()) {
    ElMessage.warning('请选择客户、车辆并填写故障描述');
    return;
  }
  if (locked.value) await request.put('/api/work-order', {id:form.id, repairContent:form.repairContent, remark:form.remark});
  else if (isEdit.value) await request.put('/api/work-order', { ...form, repairContent: canRepair ? form.repairContent : undefined });
  else {
    const {customerId,vehicleId,technicianId,faultDescription,laborFee,remark,parts}=form;
    await request.post('/api/work-order', {customerId,vehicleId,technicianId,faultDescription,laborFee,remark,parts});
  }
  ElMessage.success(isEdit.value ? '修改成功' : '新增成功');
  dialogVisible.value = false;
  fetchData();
}

async function handleDelete(id: number) {
  await ElMessageBox.confirm('确定删除？', '提示', { type: 'warning' });
  await request.delete(`/api/work-order/${id}`);
  ElMessage.success('删除成功');
  fetchData();
}

function openQuoteDialog(row: any) {
  quoteForm.workOrderId = row.id;
  quoteForm.laborFee = row.laborFee || 0;
  quoteForm.partsFee = Number((row.totalAmount - row.laborFee).toFixed(2));
  quoteForm.totalAmount = row.totalAmount;
  quoteForm.remark = '';
  quoteDialogVisible.value = true;
}

async function handleCreateQuote() {
  await request.post('/api/quote', { ...quoteForm });
  ElMessage.success('报价单已创建');
  quoteDialogVisible.value = false;
  fetchData();
}

onMounted(async () => {
  fetchData();
  fetchPartList();
  technicians.value = (await request.get('/api/work-order/technicians')).data;
  if (user.hasPermission('customer:manage')) customers.value = (await request.get('/api/customer/all')).data;
  if (user.hasPermission('vehicle:manage')) vehicles.value = (await request.get('/api/vehicle/all')).data;
});
</script>

<template>
  <div class="part-layout">
    <aside class="part-cats">
      <button type="button" class="cat-item" :class="{ active: selectedCategory === null }" @click="selectCategory(null)">
        <el-icon><Goods /></el-icon>
        <span>全部配件</span>
      </button>
      <template v-for="top in topCategories" :key="top.id">
        <button type="button" class="cat-item" :class="{ active: selectedCategory === top.id }" @click="selectCategory(top.id)">
          <el-icon><Collection /></el-icon>
          <span>{{ top.categoryName }}</span>
        </button>
        <button
          v-for="child in childrenOf(top.id)"
          :key="child.id"
          type="button"
          class="cat-item child"
          :class="{ active: selectedCategory === child.id }"
          @click="selectCategory(child.id)"
        >
          {{ child.categoryName }}
        </button>
      </template>
    </aside>

    <section class="part-content">
      <el-form :inline="true" :model="search">
        <el-form-item><el-input v-model="search.keyword" placeholder="配件名称/规格" clearable @keyup.enter="applySearch" /></el-form-item>
        <el-form-item>
          <el-select v-model="search.modelId" placeholder="全部车型" clearable filterable style="width:230px" @change="applySearch">
            <el-option v-for="m in modelList" :key="m.id" :value="m.id" :label="modelLabel(m)" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="applySearch">搜索</el-button></el-form-item>
        <el-form-item v-if="canManage"><el-button type="success" @click="openDialog()">新增配件</el-button></el-form-item>
        <el-form-item><el-button type="warning" :plain="!search.lowStock" @click="search.lowStock = !search.lowStock; applySearch()">库存预警</el-button></el-form-item>
      </el-form>

      <el-table :data="tableData" border stripe v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column label="配件名称" min-width="195">
          <template #default="{ row }">
            <button class="part-link" @click="preview = row">
              <PartPhoto :name="row.partName" :image="row.image" />{{ row.partName }}
            </button>
          </template>
        </el-table-column>
        <el-table-column label="适配车型" min-width="195" show-overflow-tooltip>
          <template #default="{ row }">{{ fitNames(row, modelList) }}</template>
        </el-table-column>
        <el-table-column prop="spec" label="规格" width="110" />
        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-tag v-if="categoryName(row.categoryId) !== '-'" size="small" effect="plain">{{ categoryName(row.categoryId) }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="60" />
        <el-table-column prop="purchasePrice" label="进价" width="80" />
        <el-table-column prop="salePrice" label="零售价" width="80" />
        <el-table-column prop="wholesalePrice" label="批发价" width="80" />
        <el-table-column label="库存" width="90">
          <template #default="{ row }">
            <span :class="{ 'stock-low': row.stockQty <= row.minStockQty }">{{ row.stockQty }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="minStockQty" label="预警值" width="70" />
        <el-table-column prop="origin" label="产地" width="90" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canManage" size="small" @click="openDialog(row)">编辑</el-button>
            <el-button v-if="canManage" size="small" type="danger" @click="handleDelete(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        style="margin-top:16px"
        background
        layout="total, sizes, prev, pager, next"
        :total="total"
        v-model:page-size="search.size"
        v-model:current-page="search.page"
        @change="fetchData"
      />

      <el-dialog :model-value="!!preview" width="min(90%,420px)" :title="preview?.partName" @close="preview = null">
        <PartPhoto v-if="preview" :name="preview.partName" :image="preview.image" style="width:100%" />
      </el-dialog>
      <el-dialog :title="isEdit ? '编辑配件' : '新增配件'" :close-on-click-modal="!saving" :close-on-press-escape="!saving" :show-close="!saving" v-model="dialogVisible" width="min(94%,740px)">
        <el-form :disabled="saving" :model="form" label-width="80px">
          <el-form-item label="配件图片">
            <PartPhoto :name="form.partName" :image="form.image" style="width:84px" />
            <input hidden type="file" ref="picker" accept="image/png,image/jpeg" @change="pickImage" />
            <el-button style="margin-left:12px" @click="picker?.click()">{{ form.image ? '更换图片' : '上传图片' }}</el-button>
            <el-button v-if="form.image" text type="danger" @click="clearImage">移除</el-button>
            <small>JPG / PNG，最大 1 MB，未上传时使用示意图</small>
          </el-form-item>
          <el-row :gutter="12">
            <el-col :span="12"><el-form-item label="名称" required><el-input v-model="form.partName" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="规格"><el-input v-model="form.spec" /></el-form-item></el-col>
          </el-row>
          <el-row :gutter="12">
            <el-col :span="12"><el-form-item label="分类"><el-select v-model="form.categoryId" clearable placeholder="选择分类" style="width:100%"><el-option v-for="c in categories" :key="c.id" :label="categoryOptionLabel(c)" :value="c.id" /></el-select></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="进价"><el-input-number v-model="form.purchasePrice" :precision="2" :min="0" style="width:100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="零售价"><el-input-number v-model="form.salePrice" :precision="2" :min="0" style="width:100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="批发价"><el-input-number v-model="form.wholesalePrice" :precision="2" :min="0" style="width:100%" /></el-form-item></el-col>
          </el-row>
          <el-row :gutter="12">
            <el-col :span="8"><el-form-item label="当前库存"><el-input-number v-model="form.stockQty" disabled :min="0" style="width:100%" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="预警值"><el-input-number v-model="form.minStockQty" :min="0" style="width:100%" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="单位"><el-input v-model="form.unit" /></el-form-item></el-col>
          </el-row>
          <el-form-item label="产地"><el-input v-model="form.origin" /></el-form-item>
          <el-form-item label="适配车型">
            <el-select v-model="form.vehicleModelIds" multiple filterable placeholder="选择适配车型" style="width:100%">
              <el-option v-for="m in modelList" :key="m.id" :label="modelLabel(m)" :value="m.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="备注"><el-input v-model="form.remark" /></el-form-item>
        </el-form>
        <template #footer>
          <el-button :disabled="saving" @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
        </template>
      </el-dialog>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import request from '../../api';
import { useUserStore } from '../../stores/user';

import PartPhoto from '../../components/PartPhoto.vue';

const preview = ref<any>(null);
const picker = ref<HTMLInputElement>();
const saving = ref(false);
let pending: File | undefined;
function clearImage() {
  pending = undefined;
  form.image = '';
}
function pickImage() {
  const input = picker.value!;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 1048576)
    return ElMessage.warning('请选择 1 MB 以内的 JPG 或 PNG 图片');
  pending = file;
  const reader = new FileReader();
  reader.onload = () => { if (pending === file) form.image = reader.result; };
  reader.readAsDataURL(file);
}

import { fitNames, modelLabel } from '../../fitment';

const search = reactive({ modelId: null as number | null, lowStock: false, page: 1, size: 10, keyword: '' });
const tableData = ref<any[]>([]);
const total = ref(0);
const loading = ref(false);
const dialogVisible = ref(false);
const canManage = useUserStore().hasPermission('purchase:manage');
const isEdit = ref(false);
const form = reactive<any>({ partName: '', spec: '', unit: '个', categoryId: null, purchasePrice: 0, salePrice: 0, wholesalePrice: 0, stockQty: 0, minStockQty: 10, origin: '', suitableModels: '', remark: '', vehicleModelIds: [] });
const modelList = ref<any[]>([]);

const categories = ref<any[]>([]);
const selectedCategory = ref<number | null>(null);
const topCategories = computed(() => categories.value.filter((c: any) => c.parentId === 0));
const childrenOf = (id: number) => categories.value.filter((c: any) => c.parentId === id);
const categoryName = (id: number | null | undefined) => {
  const c = categories.value.find((x: any) => x.id === id);
  return c ? c.categoryName : '-';
};
const categoryOptionLabel = (c: any) => {
  if (c.parentId === 0) return c.categoryName;
  const parent = categories.value.find((x: any) => x.id === c.parentId);
  return parent ? `${parent.categoryName} / ${c.categoryName}` : c.categoryName;
};

function selectCategory(id: number | null) {
  selectedCategory.value = id;
  search.page = 1;
  fetchData();
}

async function fetchData() {
  loading.value = true;
  const params: any = { ...search, keyword: search.keyword || undefined };
  if (selectedCategory.value != null) params.categoryId = selectedCategory.value;
  try {
    const res = await request.get('/api/part', { params });
    tableData.value = res.data.records;
    total.value = res.data.total;
  } finally {
    loading.value = false;
  }
}

function applySearch() {
  search.page = 1;
  fetchData();
}

async function openDialog(row?: any) {
  clearImage();
  isEdit.value = !!row;
  if (row) {
    Object.assign(form, row);
    form.vehicleModelIds = [...(row.vehicleModelIds || [])];
  } else {
    Object.assign(form, { id:undefined, version:undefined, partName: '', spec: '', unit: '个', categoryId: null, purchasePrice: 0, salePrice: 0, wholesalePrice: 0, stockQty: 0, minStockQty: 10, origin: '', suitableModels: '', remark: '', vehicleModelIds: [] });
  }
  dialogVisible.value = true;
}

async function handleSave() {
  if (saving.value || !form.partName.trim()) return ElMessage.warning('请填写配件名称');
  saving.value = true;
  try {
    if (pending) {
      const body = new FormData();
      body.append('file', pending);
      const response = await request.post('/api/part-images', body);
      pending = undefined;
      form.image = response.data;
    }
    if (isEdit.value) await request.put('/api/part', { ...form });
    else await request.post('/api/part', { ...form });
    ElMessage.success(isEdit.value ? '修改成功' : '新增成功');
    dialogVisible.value = false;
    fetchData();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(id: number) {
  await ElMessageBox.confirm('确定删除？', '提示', { type: 'warning' });
  await request.delete(`/api/part/${id}`);
  ElMessage.success('删除成功');
  fetchData();
}

async function fetchModels() {
  const res = await request.get('/api/vehicle-model/all');
  modelList.value = res.data || [];
}

async function fetchCategories() {
  const res = await request.get('/api/part-category/all');
  categories.value = res.data || [];
}

onMounted(() => {
  fetchData();
  fetchModels();
  fetchCategories();
});
</script>

<style scoped>
.part-link { display: flex; align-items: center; gap: 10px; text-align: left; cursor: zoom-in; background: none; color: var(--text-1); border: none; font-weight: 600; }
small { color: var(--text-2); margin-left: 10px; }
.part-layout {
  display: flex;
  align-items: flex-start;
  gap: 22px;
}

.part-cats {
  width: 188px;
  flex: none;
  padding: 10px;
  background: #f8fafc;
  border: 1px solid var(--line);
  border-radius: 8px;
}

.cat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  padding: 0 10px;
  margin-bottom: 2px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  color: var(--text-2);
  text-align: left;
  cursor: pointer;
}
.cat-item .el-icon { color: #94a3b8; }
.cat-item:hover { background: #eef3f5; color: var(--text-1); }
.cat-item.active {
  background: var(--brand);
  color: #fff;
  font-weight: 600;
}
.cat-item.active .el-icon { color: #fff; }
.cat-item.child {
  padding-left: 34px;
  font-size: 12px;
}

.part-content {
  flex: 1;
  min-width: 0;
}

.stock-low {
  color: #dc2626;
  font-weight: 600;
}
</style>

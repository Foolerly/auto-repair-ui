export interface DemoStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface DemoCustomer {
  customerId: number;
  phone: string;
  name: string;
  memberLevel: number;
  token: string;
}

export interface DemoVehicle {
  id: number;
  customerId: number;
  plateNumber: string;
  brand: string;
  model: string;
  mileage: number;
}

export interface DemoQuote {
  id: number;
  workOrderId: number;
  laborFee: number;
  partsFee: number;
  totalAmount: number;
  quoteStatus: number;
  remark: string;
  createTime: string;
}

export interface DemoWorkOrder {
  id: number;
  orderNo: string;
  customerId: number;
  vehicleId: number;
  faultDescription: string;
  diagnosis: string;
  repairContent: string;
  remark: string;
  workOrderStatus: number;
  totalAmount: number;
  createTime: string;
  paidAt?: string;
  paymentMethod?: number;
}

export interface DemoPart {
  id: number;
  categoryId: number;
  partName: string;
  spec: string;
  stockQty: number;
  price: number;
  image: string;
}

export interface DemoSalesOrder {
  id: number;
  orderNo: string;
  customerId: number;
  salesStatus: number;
  totalAmount: number;
  remark: string;
  createTime: string;
  paidAt?: string;
  paymentMethod?: number;
}

export interface DemoSalesOrderItem {
  id: number;
  salesOrderId: number;
  partId: number;
  partName: string;
  unitPrice: number;
  qty: number;
  totalPrice: number;
}

interface DemoCategory {
  id: number;
  categoryName: string;
}

interface DemoState {
  version: number;
  customer: DemoCustomer;
  vehicles: DemoVehicle[];
  workOrders: DemoWorkOrder[];
  quotes: DemoQuote[];
  categories: DemoCategory[];
  parts: DemoPart[];
  salesOrders: DemoSalesOrder[];
  salesOrderItems: DemoSalesOrderItem[];
}

type DemoResult<T> = {
  code: number;
  message: string;
  data: T;
};

const STORAGE_KEY = 'auto-repair.offline-demo.v1';
const DEMO_TOKEN = 'offline-demo-token';

const success = <T>(data: T, message = 'success'): DemoResult<T> => ({
  code: 200,
  message,
  data,
});

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const seedState = (): DemoState => ({
  version: 1,
  customer: {
    customerId: 1,
    phone: '13900000001',
    name: '演示车主',
    memberLevel: 2,
    token: DEMO_TOKEN,
  },
  vehicles: [
    {
      id: 1,
      customerId: 1,
      plateNumber: '粤A·D12345',
      brand: '比亚迪',
      model: '汉 EV',
      mileage: 28600,
    },
    {
      id: 2,
      customerId: 1,
      plateNumber: '粤A·F66888',
      brand: '丰田',
      model: '凯美瑞',
      mileage: 46200,
    },
  ],
  workOrders: [
    {
      id: 1,
      orderNo: 'WX20261128001',
      customerId: 1,
      vehicleId: 1,
      faultDescription: '低速刹车时有轻微异响，需要检查刹车片。',
      diagnosis: '前轮刹车片磨损接近下限。',
      repairContent: '更换前刹车片并清洁制动卡钳。',
      remark: '预计今天完成',
      workOrderStatus: 4,
      totalAmount: 0,
      createTime: '2026-11-28T01:30:00.000Z',
    },
    {
      id: 2,
      orderNo: 'WX20261128002',
      customerId: 1,
      vehicleId: 2,
      faultDescription: '空调制冷不足，出风口风量偏小。',
      diagnosis: '空调滤芯堵塞，冷媒压力偏低。',
      repairContent: '更换空调滤芯，补充冷媒。',
      remark: '等待客户确认报价',
      workOrderStatus: 2,
      totalAmount: 720,
      createTime: '2026-11-28T02:10:00.000Z',
    },
    {
      id: 3,
      orderNo: 'WX20261120003',
      customerId: 1,
      vehicleId: 1,
      faultDescription: '常规保养。',
      diagnosis: '机油和机滤达到更换周期。',
      repairContent: '更换机油、机油滤清器。',
      remark: '',
      workOrderStatus: 6,
      totalAmount: 1280,
      createTime: '2026-11-20T03:00:00.000Z',
      paidAt: '2026-11-20T08:00:00.000Z',
      paymentMethod: 2,
    },
  ],
  quotes: [
    {
      id: 1,
      workOrderId: 2,
      laborFee: 240,
      partsFee: 480,
      totalAmount: 720,
      quoteStatus: 0,
      remark: '更换空调滤芯并补充冷媒，报价含工时费。',
      createTime: '2026-11-28T02:30:00.000Z',
    },
  ],
  categories: [
    { id: 1, categoryName: '保养耗材' },
    { id: 2, categoryName: '制动系统' },
    { id: 3, categoryName: '空调系统' },
  ],
  parts: [
    {
      id: 1,
      categoryId: 1,
      partName: '全合成机油 5W-30',
      spec: '4L',
      stockQty: 18,
      price: 298,
      image: '',
    },
    {
      id: 2,
      categoryId: 1,
      partName: '空气滤清器',
      spec: '通用型',
      stockQty: 26,
      price: 86,
      image: '',
    },
    {
      id: 3,
      categoryId: 2,
      partName: '前刹车片',
      spec: '陶瓷配方',
      stockQty: 12,
      price: 480,
      image: '',
    },
    {
      id: 4,
      categoryId: 2,
      partName: '制动液 DOT4',
      spec: '1L',
      stockQty: 20,
      price: 68,
      image: '',
    },
    {
      id: 5,
      categoryId: 3,
      partName: '空调滤芯',
      spec: '活性炭',
      stockQty: 15,
      price: 128,
      image: '',
    },
    {
      id: 6,
      categoryId: 3,
      partName: '车用冷媒 R134a',
      spec: '300g',
      stockQty: 9,
      price: 95,
      image: '',
    },
  ],
  salesOrders: [
    {
      id: 101,
      orderNo: 'XS20261125001',
      customerId: 1,
      salesStatus: 1,
      totalAmount: 426,
      remark: '演示配件订单',
      createTime: '2026-11-25T03:00:00.000Z',
      paidAt: '2026-11-25T03:05:00.000Z',
      paymentMethod: 2,
    },
  ],
  salesOrderItems: [
    {
      id: 1,
      salesOrderId: 101,
      partId: 5,
      partName: '空调滤芯',
      unitPrice: 128,
      qty: 1,
      totalPrice: 128,
    },
    {
      id: 2,
      salesOrderId: 101,
      partId: 1,
      partName: '全合成机油 5W-30',
      unitPrice: 298,
      qty: 1,
      totalPrice: 298,
    },
  ],
});

const nextId = (items: Array<{ id: number }>) =>
  items.reduce((max, item) => Math.max(max, item.id), 0) + 1;

const datePart = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

export class OfflineDemoRepository {
  private readonly storage: DemoStorage;
  private readonly now: () => Date;
  private state: DemoState;

  constructor(
    storage: DemoStorage,
    now: () => Date = () => new Date(),
  ) {
    this.storage = storage;
    this.now = now;
    this.state = this.loadState();
  }

  async clientLogin(payload: { phone: string; password: string }) {
    this.validatePhone(payload.phone);
    if (!payload.password || payload.password.length < 6) {
      throw new Error('密码至少6位');
    }
    this.state.customer.phone = payload.phone;
    this.persist();
    return success(clone(this.state.customer), '登录成功');
  }

  async clientRegister(payload: { phone: string; password: string; name: string }) {
    this.validatePhone(payload.phone);
    if (!payload.name?.trim()) {
      throw new Error('请输入姓名');
    }
    if (!payload.password || payload.password.length < 6) {
      throw new Error('密码至少6位');
    }
    this.state.customer.phone = payload.phone;
    this.state.customer.name = payload.name.trim();
    this.persist();
    return success(clone(this.state.customer), '注册成功');
  }

  async updateProfile(name: string) {
    if (!name.trim() || name.trim().length > 50) throw new Error('请填写 1 至 50 字的姓名');
    this.state.customer.name = name.trim();
    this.persist();
    return success({name:this.state.customer.name});
  }

  async updateVehicle(data: DemoVehicle) {
    const vehicle = this.state.vehicles.find(v=>v.id===data.id && v.customerId===this.state.customer.customerId);
    if (!vehicle) throw new Error('未找到车辆');
    const plateNumber=data.plateNumber.trim();
    if (!plateNumber || data.mileage<0) throw new Error('请检查车牌和里程');
    if (this.state.vehicles.some(v=>v.id!==data.id && v.plateNumber===plateNumber)) throw new Error('该车牌号已存在');
    Object.assign(vehicle, {plateNumber,brand:data.brand,model:data.model,mileage:data.mileage});
    this.persist();
    return success(clone(vehicle));
  }

  async deleteVehicle(id: number) {
    if (this.state.workOrders.some(o=>o.vehicleId===id)) throw new Error('车辆已有工单，不能删除');
    this.state.vehicles=this.state.vehicles.filter(v=>v.id!==id || v.customerId!==this.state.customer.customerId);
    this.persist();
    return success(null);
  }

  async getVehicles(customerId: number) {
    return success(
      clone(this.state.vehicles.filter(vehicle => vehicle.customerId === customerId)),
    );
  }

  async addVehicle(payload: Omit<DemoVehicle, 'id'>) {
    const plateNumber = String(payload.plateNumber || '').trim();
    if (!plateNumber) {
      throw new Error('请输入车牌号');
    }
    if (this.state.vehicles.some(vehicle => vehicle.plateNumber === plateNumber)) {
      throw new Error('该车牌号已存在');
    }
    const vehicle: DemoVehicle = {
      ...payload,
      id: nextId(this.state.vehicles),
      plateNumber,
      customerId: payload.customerId || this.state.customer.customerId,
    };
    this.state.vehicles.push(vehicle);
    this.persist();
    return success(clone(vehicle), '添加成功');
  }

  async createWorkOrderApi(payload: {
    vehicleId: number;
    faultDescription: string;
    remark?: string;
  }) {
    const vehicle = this.state.vehicles.find(
      item =>
        item.id === Number(payload.vehicleId) &&
        item.customerId === this.state.customer.customerId,
    );
    if (!vehicle) {
      throw new Error('请选择有效车辆');
    }
    if (!payload.faultDescription?.trim()) {
      throw new Error('请输入故障描述');
    }
    const createdAt = this.now();
    const id = nextId(this.state.workOrders);
    const order: DemoWorkOrder = {
      id,
      orderNo: `WX${datePart(createdAt)}${String(id).padStart(3, '0')}`,
      customerId: this.state.customer.customerId,
      vehicleId: vehicle.id,
      faultDescription: payload.faultDescription.trim(),
      diagnosis: '',
      repairContent: '',
      remark: payload.remark?.trim() || '',
      workOrderStatus: 0,
      totalAmount: 0,
      createTime: createdAt.toISOString(),
    };
    this.state.workOrders.push(order);
    this.persist();
    return success(clone(order), '预约提交成功');
  }

  async getMyOrders() {
    const orders = this.state.workOrders
      .filter(order => order.customerId === this.state.customer.customerId)
      .sort((left, right) => right.createTime.localeCompare(left.createTime));
    return success(clone(orders));
  }

  async getOrderDetail(id: number) {
    const order = this.state.workOrders.find(
      item => item.id === Number(id) && item.customerId === this.state.customer.customerId,
    );
    if (!order) {
      throw new Error('工单不存在');
    }
    const quote =
      this.state.quotes.find(item => item.workOrderId === order.id) || null;
    return success({
      order: clone(order),
      quote: clone(quote),
    });
  }

  async getQuote(workOrderId: number) {
    const order = this.state.workOrders.find(
      item =>
        item.id === Number(workOrderId) &&
        item.customerId === this.state.customer.customerId,
    );
    if (!order) {
      throw new Error('工单不存在');
    }
    const quote = this.state.quotes.find(item => item.workOrderId === order.id);
    if (!quote) {
      throw new Error('暂无报价');
    }
    return success(clone(quote));
  }

  async confirmQuote(id: number) {
    return this.updateQuoteStatus(id, 1, 3, '已确认报价');
  }

  async rejectQuote(id: number, remark?: string) {
    const quote = this.findQuote(id);
    this.state.quotes = this.state.quotes.map(item =>
      item.id === quote.id
        ? {
            ...item,
            quoteStatus: 2,
            remark: remark?.trim()
              ? `${item.remark}；客户拒绝原因：${remark.trim()}`
              : item.remark,
          }
        : item,
    );
    this.updateWorkOrderStatus(quote.workOrderId, 7);
    this.persist();
    return success(clone(this.findQuote(id)), '已拒绝报价');
  }

  async clientPay(payload: {
    workOrderId: number;
    paymentMethod: number;
  }) {
    const order = this.findWorkOrder(payload.workOrderId);
    order.workOrderStatus = 6;
    order.paymentMethod = payload.paymentMethod;
    order.paidAt = this.now().toISOString();
    this.persist();
    return success(clone(order), '支付成功');
  }

  async getMallCategories() {
    return success(clone(this.state.categories));
  }

  async getMallModels() {
    return success([
      { id: 1, brand: '比亚迪', series: '汉 EV' },
      { id: 2, brand: '丰田', series: '凯美瑞' },
    ]);
  }

  async getMallParts(params: { categoryId?: number; keyword?: string } = {}) {
    const keyword = String(params.keyword || '').trim().toLowerCase();
    const parts = this.state.parts.filter(part => {
      const matchesCategory =
        params.categoryId == null || part.categoryId === Number(params.categoryId);
      const matchesKeyword =
        !keyword ||
        part.partName.toLowerCase().includes(keyword) ||
        part.spec.toLowerCase().includes(keyword);
      return matchesCategory && matchesKeyword;
    });
    // 仅供离线界面演示，在线数据来自后台关联表。
    const demoLinks: Record<number, number[]> = { 1: [2], 2: [2], 3: [1], 5: [1, 2] };
    return success(clone(parts.map(p => ({ ...p, vehicleModelIds: demoLinks[p.id] || [] }))));
  }

  async createClientSalesOrder(payload: {
    remark?: string;
    items: Array<{ partId: number; qty: number }>;
  }) {
    if (!payload.items?.length) {
      throw new Error('请选择配件');
    }
    const createdAt = this.now();
    const id = nextId(this.state.salesOrders);
    const items: DemoSalesOrderItem[] = payload.items.map((item, index) => {
      const part = this.state.parts.find(candidate => candidate.id === Number(item.partId));
      if (!part) {
        throw new Error('配件不存在');
      }
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty <= 0 || qty > part.stockQty) {
        throw new Error(`${part.partName} 库存不足`);
      }
      return {
        id: this.state.salesOrderItems.length + index + 1,
        salesOrderId: id,
        partId: part.id,
        partName: part.partName,
        unitPrice: part.price,
        qty,
        totalPrice: part.price * qty,
      };
    });
    const order: DemoSalesOrder = {
      id,
      orderNo: `XS${datePart(createdAt)}${String(id).padStart(3, '0')}`,
      customerId: this.state.customer.customerId,
      salesStatus: 0,
      totalAmount: items.reduce((sum, item) => sum + item.totalPrice, 0),
      remark: payload.remark?.trim() || '',
      createTime: createdAt.toISOString(),
    };
    this.state.salesOrders.push(order);
    this.state.salesOrderItems.push(...items);
    for (const item of items) {
      const part = this.state.parts.find(candidate => candidate.id === item.partId);
      if (part) {
        part.stockQty -= item.qty;
      }
    }
    this.persist();
    return success(clone(order), '下单成功');
  }

  async getMySalesOrders() {
    const orders = this.state.salesOrders
      .filter(order => order.customerId === this.state.customer.customerId)
      .sort((left, right) => right.createTime.localeCompare(left.createTime));
    return success(clone(orders));
  }

  async getMySalesOrderDetail(id: number) {
    const order = this.state.salesOrders.find(
      item => item.id === Number(id) && item.customerId === this.state.customer.customerId,
    );
    if (!order) {
      throw new Error('配件订单不存在');
    }
    const items = this.state.salesOrderItems.filter(item => item.salesOrderId === order.id);
    return success({
      order: clone(order),
      items: clone(items),
    });
  }

  async payClientSalesOrder(id: number, paymentMethod: number) {
    const order = this.state.salesOrders.find(
      item => item.id === Number(id) && item.customerId === this.state.customer.customerId,
    );
    if (!order) {
      throw new Error('配件订单不存在');
    }
    if (order.salesStatus !== 0) {
      throw new Error('当前订单无需支付');
    }
    order.salesStatus = 1;
    order.paymentMethod = paymentMethod;
    order.paidAt = this.now().toISOString();
    this.persist();
    return success(clone(order), '支付成功');
  }

  reset() {
    this.state = seedState();
    this.persist();
  }

  private updateQuoteStatus(
    id: number,
    quoteStatus: number,
    workOrderStatus: number,
    message: string,
  ) {
    const quote = this.findQuote(id);
    this.state.quotes = this.state.quotes.map(item =>
      item.id === quote.id ? { ...item, quoteStatus } : item,
    );
    this.updateWorkOrderStatus(quote.workOrderId, workOrderStatus);
    this.persist();
    return success(clone(this.findQuote(id)), message);
  }

  private findQuote(id: number) {
    const quote = this.state.quotes.find(
      item =>
        item.id === Number(id) &&
        this.state.workOrders.some(
          order =>
            order.id === item.workOrderId &&
            order.customerId === this.state.customer.customerId,
        ),
    );
    if (!quote) {
      throw new Error('报价不存在');
    }
    return quote;
  }

  private findWorkOrder(id: number) {
    const order = this.state.workOrders.find(
      item => item.id === Number(id) && item.customerId === this.state.customer.customerId,
    );
    if (!order) {
      throw new Error('工单不存在');
    }
    return order;
  }

  private updateWorkOrderStatus(id: number, status: number) {
    const order = this.findWorkOrder(id);
    order.workOrderStatus = status;
  }

  private validatePhone(phone: string) {
    if (!/^1\d{10}$/.test(phone)) {
      throw new Error('请输入正确的手机号');
    }
  }

  private loadState(): DemoState {
    const raw = this.storage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed.version === 1) {
          return parsed;
        }
      } catch {
        // Corrupted demo data falls back to the seeded state.
      }
    }
    const seeded = seedState();
    this.storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  private persist() {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }
}

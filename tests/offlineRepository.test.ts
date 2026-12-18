import { describe, expect, it } from 'vitest';
import { OfflineDemoRepository, type DemoStorage } from '../src/demo/offlineRepository';

class MemoryStorage implements DemoStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

const fixedNow = () => new Date('2026-11-28T08:00:00.000Z');

describe('OfflineDemoRepository', () => {
  it('keeps profile and vehicle edits while retaining vehicles with history', async () => {
    const storage = new MemoryStorage();
    const repository = new OfflineDemoRepository(storage, fixedNow);
    expect(typeof repository.updateProfile).toBe('function');
    await repository.updateProfile('车主甲');
    const car = (await repository.getVehicles(1)).data[0]!;
    await repository.updateVehicle({...car, mileage: 4321});
    await expect(repository.deleteVehicle(car.id)).rejects.toThrow('工单');
    const next = new OfflineDemoRepository(storage, fixedNow);
    expect((await next.getVehicles(1)).data[0]?.mileage).toBe(4321);
    expect((await next.clientLogin({phone:'13900000001',password:'123456'})).data.name).toBe('车主甲');
  });

  it('logs in with the offline demo account', async () => {
    const repository = new OfflineDemoRepository(new MemoryStorage(), fixedNow);

    const result = await repository.clientLogin({
      phone: '13900000001',
      password: '123456',
    });

    expect(result.data.name).toBe('演示车主');
    expect(result.data.phone).toBe('13900000001');
    expect(result.data.token).toBe('offline-demo-token');
  });

  it('persists a newly added vehicle across repository instances', async () => {
    const storage = new MemoryStorage();
    const repository = new OfflineDemoRepository(storage, fixedNow);

    await repository.addVehicle({
      customerId: 1,
      plateNumber: '粤A88888',
      brand: '比亚迪',
      model: '汉 EV',
      mileage: 32000,
    });

    const reopened = new OfflineDemoRepository(storage, fixedNow);
    const result = await reopened.getVehicles(1);

    expect(result.data.some(vehicle => vehicle.plateNumber === '粤A88888')).toBe(true);
  });

  it('creates a work order and includes it in the customer order list', async () => {
    const repository = new OfflineDemoRepository(new MemoryStorage(), fixedNow);

    const created = await repository.createWorkOrderApi({
      vehicleId: 1,
      faultDescription: '空调制冷不足',
      remark: '预约周六上午',
    });
    const orders = await repository.getMyOrders();

    expect(created.data.faultDescription).toBe('空调制冷不足');
    expect(created.data.workOrderStatus).toBe(0);
    expect(orders.data[0].id).toBe(created.data.id);
  });

  it('confirms a quote and advances its work order status', async () => {
    const repository = new OfflineDemoRepository(new MemoryStorage(), fixedNow);

    const confirmed = await repository.confirmQuote(1);
    const detail = await repository.getOrderDetail(2);

    expect(confirmed.data.quoteStatus).toBe(1);
    expect(detail.data.quote.quoteStatus).toBe(1);
    expect(detail.data.order.workOrderStatus).toBe(3);
  });

  it('creates a local mall order and marks it paid', async () => {
    const repository = new OfflineDemoRepository(new MemoryStorage(), fixedNow);

    const created = await repository.createClientSalesOrder({
      remark: '离线演示订单',
      items: [
        { partId: 1, qty: 2 },
        { partId: 2, qty: 1 },
      ],
    });
    await repository.payClientSalesOrder(created.data.id, 2);

    const detail = await repository.getMySalesOrderDetail(created.data.id);

    expect(created.data.salesStatus).toBe(0);
    expect(created.data.totalAmount).toBeGreaterThan(0);
    expect(detail.data.order.salesStatus).toBe(1);
    expect(detail.data.items).toHaveLength(2);
  });

  it('filters mall parts by category and keyword', async () => {
    const repository = new OfflineDemoRepository(new MemoryStorage(), fixedNow);

    const result = await repository.getMallParts({
      categoryId: 1,
      keyword: '机油',
    });

    expect(result.data).toHaveLength(1);
    expect(result.data[0].partName).toContain('机油');
  });
});

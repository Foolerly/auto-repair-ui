import axios from 'axios';
import { ElMessage } from 'element-plus';
import { OfflineDemoRepository } from '../demo/offlineRepository';
import { executeH5Request } from './h5Request';

const request = axios.create({
  timeout: 10000,
});

// 请求拦截器：自动附加 JWT Token
request.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

request.interceptors.response.use(
  (res) => {
    const data = res.data;
    if (data.code !== 200) {
      ElMessage.error(data.message || '请求失败');
      return Promise.reject(new Error(data.message));
    }
    return data;
  },
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('userInfo');
      window.location.href = '/login';
      return Promise.reject(err);
    }
    if (err.response?.status === 403) {
      ElMessage.error('没有操作权限');
      return Promise.reject(err);
    }
    ElMessage.error('网络错误：' + err.message);
    return Promise.reject(err);
  }
);

/** 登录 */
export function loginApi(username: string, password: string) {
  return request.post<any, { code: number; message: string; data: any }>('/api/auth/login', { username, password });
}

// ===== H5 客户端 API =====

export function getCustomer() {
  const raw = sessionStorage.getItem('customer')
  if (!raw || raw === 'undefined') return null
  try { return JSON.parse(raw) } catch { return null }
}

export function setCustomer(c: any) {
  sessionStorage.setItem('customer', JSON.stringify(c))
}

export function clearCustomer() {
  sessionStorage.removeItem('customer')
}

// H5 客户与员工是两套身份，必须用独立实例携带各自的 Token，避免同浏览器互相污染
const clientRequest = axios.create({
  timeout: 10000,
});

clientRequest.interceptors.request.use((config) => {
  const customer = getCustomer();
  if (customer?.token) {
    config.headers.Authorization = `Bearer ${customer.token}`;
  }
  if (window.location.hostname.endsWith('.ngrok-free.dev')) {
    config.headers['ngrok-skip-browser-warning'] = 'true';
  }
  return config;
});

clientRequest.interceptors.response.use(
  (res) => {
    const data = res.data;
    if (data.code !== 200) {
      ElMessage.error(data.message || '请求失败');
      return Promise.reject(new Error(data.message));
    }
    return data;
  },
  (err) => {
    if (err.response?.status === 401) {
      clearCustomer();
      ElMessage.warning('登录已失效，请重新登录');
      if (window.location.pathname !== '/h5/login') {
        window.location.href = '/h5/login';
      }
      return Promise.reject(err);
    }
    if (err.response?.status === 403) {
      ElMessage.error('没有操作权限');
      return Promise.reject(err);
    }
    ElMessage.error('网络错误：' + err.message);
    return Promise.reject(err);
  }
);

export const isOfflineDemo = import.meta.env.VITE_DEMO_MODE === 'offline';

let offlineRepository: OfflineDemoRepository | null = null;

const getOfflineRepository = () => {
  if (!offlineRepository) {
    offlineRepository = new OfflineDemoRepository(localStorage);
  }
  return offlineRepository;
};

const h5Request = (online: () => Promise<unknown>, local: () => Promise<unknown>) =>
  executeH5Request<any>(isOfflineDemo, online, local, error => {
    ElMessage.error(error.message);
  });

export const clientRegister = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/client/register', data),
    () => getOfflineRepository().clientRegister(data),
  );
export const clientLogin = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/client/login', data),
    () => getOfflineRepository().clientLogin(data),
  );
export const getMyOrders = () =>
  h5Request(
    () => clientRequest.get('/api/client/orders'),
    () => getOfflineRepository().getMyOrders(),
  );
export const getOrderDetail = (id: number) =>
  h5Request(
    () => clientRequest.get(`/api/client/orders/${id}`),
    () => getOfflineRepository().getOrderDetail(id),
  );
export const getQuote = (workOrderId: number) =>
  h5Request(
    () => clientRequest.get(`/api/quote/work-order/${workOrderId}`),
    () => getOfflineRepository().getQuote(workOrderId),
  );
export const confirmQuote = (id: number) =>
  h5Request(
    () => clientRequest.put(`/api/quote/${id}/confirm`),
    () => getOfflineRepository().confirmQuote(id),
  );
export const rejectQuote = (id: number, remark?: string) =>
  h5Request(
    () => clientRequest.put(`/api/quote/${id}/reject`, remark ? { remark } : {}),
    () => getOfflineRepository().rejectQuote(id, remark),
  );
export const clientPay = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/client/pay', data),
    () => getOfflineRepository().clientPay(data),
  );
export const createWorkOrderAlipayPayment = (id: number) =>
  h5Request(
    () => clientRequest.post(`/api/client/payments/work-order/${id}`),
    async () => {
      const paid: any = await getOfflineRepository().clientPay({
        workOrderId: id,
        paymentMethod: 3,
      });
      return {
        code: 200,
        message: paid.message,
        data: {
          paymentNo: `OFFLINE-WO-${id}`,
          paymentForm: '',
          paymentStatus: 1,
        },
      };
    },
  );
export const updateProfile = (name: string) => h5Request(
  () => clientRequest.put('/api/client/profile', {name}),
  () => getOfflineRepository().updateProfile(name),
);
export const updateVehicle = (data: any) => h5Request(
  () => clientRequest.put('/api/vehicle', data),
  () => getOfflineRepository().updateVehicle(data),
);
export const deleteVehicle = (id: number) => h5Request(
  () => clientRequest.delete('/api/vehicle/' + id),
  () => getOfflineRepository().deleteVehicle(id),
);
export const getVehicles = (customerId: number) =>
  h5Request(
    () => clientRequest.get(`/api/vehicle/customer/${customerId}`),
    () => getOfflineRepository().getVehicles(customerId),
  );
export const addVehicle = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/vehicle', data),
    () => getOfflineRepository().addVehicle(data),
  );
export const createWorkOrderApi = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/work-order', data),
    () => getOfflineRepository().createWorkOrderApi(data),
  );

// ===== H5 配件商城 =====
export const getMallModels = () =>
  h5Request(
    () => clientRequest.get('/api/client/vehicle-models'),
    () => getOfflineRepository().getMallModels(),
  );
export const getMallParts = (params?: any) =>
  h5Request(
    () => clientRequest.get('/api/client/parts', { params }),
    () => getOfflineRepository().getMallParts(params),
  );
export const getMallCategories = () =>
  h5Request(
    () => clientRequest.get('/api/client/part-categories'),
    () => getOfflineRepository().getMallCategories(),
  );
export const createClientSalesOrder = (data: any) =>
  h5Request(
    () => clientRequest.post('/api/client/sales-order', data),
    () => getOfflineRepository().createClientSalesOrder(data),
  );
export const getMySalesOrders = () =>
  h5Request(
    () => clientRequest.get('/api/client/sales-orders'),
    () => getOfflineRepository().getMySalesOrders(),
  );
export const getMySalesOrderDetail = (id: number) =>
  h5Request(
    () => clientRequest.get(`/api/client/sales-orders/${id}`),
    () => getOfflineRepository().getMySalesOrderDetail(id),
  );
export const payClientSalesOrder = (id: number, paymentMethod: number) =>
  h5Request(
    () => clientRequest.post(`/api/client/sales-orders/${id}/pay`, { paymentMethod }),
    () => getOfflineRepository().payClientSalesOrder(id, paymentMethod),
  );
export const createSalesOrderAlipayPayment = (id: number) =>
  h5Request(
    () => clientRequest.post(`/api/client/payments/sales-order/${id}`),
    async () => {
      const paid: any = await getOfflineRepository().payClientSalesOrder(id, 3);
      return {
        code: 200,
        message: paid.message,
        data: {
          paymentNo: `OFFLINE-SO-${id}`,
          paymentForm: '',
          paymentStatus: 1,
        },
      };
    },
  );
export const getClientPaymentStatus = (paymentNo: string) =>
  h5Request(
    () => clientRequest.get(`/api/client/payments/${encodeURIComponent(paymentNo)}`),
    async () => ({
      code: 200,
      message: 'success',
      data: {
        paymentNo,
        paymentStatus: 1,
        paymentMethod: 3,
        amount: 0,
        providerTradeNo: null,
        paymentTime: new Date().toISOString(),
      },
    }),
  );

export const resetOfflineDemo = () => {
  getOfflineRepository().reset();
};

export default request;

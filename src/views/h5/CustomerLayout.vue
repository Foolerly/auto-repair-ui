<template>
  <router-view />
  <nav v-if="tabs.some(tab => tab.path === route.path)" aria-label="车主服务">
    <router-link v-for="tab in tabs" :key="tab.path" :to="tab.path">
      <el-icon :size="20"><component :is="tab.icon" /></el-icon>
      {{ tab.title }}
    </router-link>
  </nav>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { House, ShoppingBag, Tickets, Tools } from '@element-plus/icons-vue'
const route = useRoute()
const tabs = [
  { title: '首页', path: '/h5/home', icon: House },
  { title: '商城', path: '/h5/mall', icon: ShoppingBag },
  { title: '配件订单', path: '/h5/my-orders', icon: Tickets },
  { title: '维修记录', path: '/h5/history', icon: Tools },
]
</script>

<style scoped>
nav {
  position: sticky;
  bottom: 0;
  z-index: 12;
  margin: 0 auto;
  max-width: 640px;
  display: flex;
  padding: 8px 0 calc(8px + env(safe-area-inset-bottom));
  background: white;
  border-top: 1px solid var(--line);
  box-shadow: 0 -4px 14px #14394806;
}
a { display: grid; justify-items: center; gap: 4px; flex: 1; color: var(--text-2); text-decoration: none; font-size: 12px; }
.router-link-active { color: var(--brand-dark); font-weight: 600; }
</style>

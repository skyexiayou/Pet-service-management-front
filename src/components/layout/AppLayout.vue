<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
    <!-- 侧边栏 -->
    <Sidebar
        :collapsed="sidebarCollapsed"
        :menu-items="menuItems"
        @toggle="toggleSidebar"
    />

    <!-- 主内容容器 -->
    <div class="app-main">
      <!-- 顶部导航栏 -->
      <TopBar
          :user="currentUser"
          :breadcrumbs="breadcrumbs"
          :has-notifications="hasNotifications"
          @toggle-sidebar="toggleSidebar"
          @logout="handleLogout"
      />

      <!-- 页面内容区域 -->
      <div class="app-content">
        <slot></slot>
      </div>
    </div>

    <!-- 移动端遮罩层 -->
    <div
        v-if="!sidebarCollapsed && isMobile"
        class="sidebar-overlay"
        @click="toggleSidebar"
    ></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './Sidebar.vue'
import TopBar from './TopBar.vue'

const props = defineProps({
  menuItems: {
    type: Array,
    required: true
  },
  currentUser: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['logout'])

const route = useRoute()
const sidebarCollapsed = ref(false)
const isMobile = ref(false)
const hasNotifications = ref(false)

// 根据路由生成面包屑
const breadcrumbs = computed(() => {
  const crumbs = [{ label: '首页', path: '/' }]

  const routeMap = {
    '/pet-profile': '宠物档案',
    '/medical': '医疗服务',
    '/foster': '寄养服务',
    '/grooming': '美容服务',
    '/products': '宠物用品',
    '/cart': '购物车',
    '/orders': '订单管理',
    '/appointments': '预约管理',
    '/user-center': '个人中心',
    '/leave-applications': '员工请假管理',
    '/report': '报表'
  }

  if (route.path !== '/' && routeMap[route.path]) {
    crumbs.push({ label: routeMap[route.path], path: route.path })
  }

  return crumbs
})

// 切换侧边栏折叠状态
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

// 处理退出登录
const handleLogout = () => {
  emit('logout')
}

// 检测是否为移动端
const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
  if (isMobile.value) {
    sidebarCollapsed.value = true
  }
}

// 挂载时初始化检测
onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

// 卸载时移除监听
onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background-color: var(--color-bg-secondary);
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: var(--sidebar-width);
  transition: margin-left var(--transition-base);
}

.sidebar-collapsed .app-main {
  margin-left: var(--sidebar-collapsed-width);
}

.app-content {
  flex: 1;
  padding: var(--spacing-lg);
  max-width: 100%;
  width: 100%;
  margin: 0;
  transition: all var(--transition-base);
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--color-bg-overlay);
  z-index: calc(var(--z-fixed) - 1);
  animation: fadeIn var(--transition-fast);
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 响应式适配 */
@media (max-width: 768px) {
  .app-main {
    margin-left: 0;
  }

  .app-content {
    padding: var(--spacing-md);
  }
}
</style>
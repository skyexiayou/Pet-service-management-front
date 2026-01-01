<template>
  <!-- 登录后使用新布局 -->
  <AppLayout 
    v-if="isLoggedIn"
    :menu-items="menuItems"
    :current-user="currentUser"
    @logout="logout"
  >
    <router-view></router-view>
  </AppLayout>
  
  <!-- 登录前使用简单布局 -->
  <div v-else class="simple-layout">
    <header class="simple-header">
      <div class="header-content">
        <h1>宠物管理服务系统</h1>
        <nav class="simple-nav">
          <router-link to="/" class="nav-link">首页</router-link>
          <router-link to="/login" class="nav-link">登录</router-link>
          <router-link to="/register" class="nav-link">注册</router-link>
        </nav>
      </div>
    </header>
    <main class="simple-main">
      <router-view></router-view>
    </main>
    <footer class="simple-footer">
      <p>&copy; 2025 宠物管理服务系统. All rights reserved.</p>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppLayout from './components/layout/AppLayout.vue'

const router = useRouter()
const route = useRoute()
const isLoggedIn = ref(false)
const userRole = ref('user')
const userName = ref('用户')

// 当前用户信息
const currentUser = computed(() => ({
  username: userName.value,
  role: userRole.value,
  avatar: null
}))

// 菜单配置
const menuItems = computed(() => {
  const baseItems = [
    { id: 'home', label: '服务首页', icon: '🏠', path: '/' },
    { 
      id: 'pet-profile', 
      label: userRole.value === 'admin' ? '宠物档案管理' : '我的宠物', 
      icon: '🐾', 
      path: '/pet-profile' 
    },
    { id: 'medical', label: '医疗服务', icon: '⚕️', path: '/medical' },
    { id: 'foster', label: '寄养服务', icon: '🏠', path: '/foster' },
    { id: 'grooming', label: '美容服务', icon: '✂️', path: '/grooming' },
    { id: 'products', label: '宠物用品', icon: '🛒', path: '/products' },
    { 
      id: 'orders', 
      label: userRole.value === 'admin' ? '订单管理' : '我的订单', 
      icon: '📦', 
      path: '/orders' 
    },
    { 
      id: 'appointments', 
      label: userRole.value === 'admin' ? '预约管理' : '我的预约', 
      icon: '📅', 
      path: '/appointments' 
    },
    { 
      id: 'user-center', 
      label: userRole.value === 'admin' ? '用户管理' : '个人中心', 
      icon: '👤', 
      path: '/user-center' 
    }
  ]
  
  // 普通用户专用菜单 - 购物车
  if (userRole.value !== 'admin') {
    // 在宠物用品后面插入购物车
    const productsIndex = baseItems.findIndex(item => item.id === 'products')
    if (productsIndex !== -1) {
      baseItems.splice(productsIndex + 1, 0, {
        id: 'cart',
        label: '购物车',
        icon: '🛍️',
        path: '/cart'
      })
    }
  }
  
  // 管理员专用菜单
  if (userRole.value === 'admin') {
    baseItems.push({
      id: 'leave-applications',
      label: '员工请假管理',
      icon: '📋',
      path: '/leave-applications'
    })
    baseItems.push({
      id: 'report',
      label: '报表',
      icon: '📊',
      path: '/report'
    })
  }
  
  return baseItems
})

// 检查登录状态和用户角色
const checkLoginStatus = () => {
  const token = localStorage.getItem('token')
  isLoggedIn.value = token !== null
  if (isLoggedIn.value) {
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo)
        userRole.value = user.role || 'user'
        userName.value = user.username || user.name || '用户'
      } catch (e) {
        console.error('解析用户信息失败:', e)
        userRole.value = 'user'
        userName.value = '用户'
      }
    } else {
      userRole.value = 'user'
      userName.value = '用户'
    }
  } else {
    userRole.value = 'user'
    userName.value = '用户'
  }
}

// 退出登录
const logout = () => {
  if (confirm('确定要退出登录吗？')) {
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    isLoggedIn.value = false
    userRole.value = 'user'
    userName.value = '用户'
    alert('已退出登录')
    router.push('/login')
  }
}

// 组件挂载时检查登录状态
onMounted(() => {
  checkLoginStatus()
})

// 监听路由变化，每次路由切换时都重新检查登录状态
watch(() => route.path, () => {
  checkLoginStatus()
})
</script>

<style scoped>
/* 登录前的简单布局样式 */
.simple-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.simple-header {
  background-color: #4CAF50;
  color: white;
  padding: 0.75rem 2rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  width: 100%;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  max-width: 100%;
  margin: 0;
}

.simple-header h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
}

.simple-nav {
  display: flex;
  gap: 1.5rem;
}

.nav-link {
  color: white;
  text-decoration: none;
  font-size: 1rem;
  font-weight: 500;
  padding: 0.5rem 0;
  transition: all 0.3s ease;
  position: relative;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: #e8f5e8;
  text-decoration: none;
}

.simple-main {
  flex: 1;
  width: 100%;
  padding: 2rem;
}

.simple-footer {
  background-color: #f0f0f0;
  color: #666;
  text-align: center;
  padding: 1rem;
  margin-top: auto;
  border-top: 1px solid #e0e0e0;
}

.simple-footer p {
  margin: 0;
  font-size: 0.85rem;
}

/* 响应式 */
@media (max-width: 768px) {
  .simple-header {
    padding: 1rem;
  }
  
  .simple-header h1 {
    font-size: 1.25rem;
  }
  
  .simple-nav {
    gap: 1rem;
  }
  
  .nav-link {
    font-size: 0.9rem;
  }
}

@media (max-width: 480px) {
  .simple-header {
    padding: 0.75rem;
  }
  
  .simple-header h1 {
    font-size: 1.1rem;
  }
  
  .simple-nav {
    gap: 0.75rem;
  }
  
  .nav-link {
    font-size: 0.85rem;
  }
}
</style>
<template>
  <header class="topbar">
    <!-- 左侧：汉堡菜单 + 首页按钮 -->
    <div class="topbar-left">
      <button class="hamburger-btn" @click="$emit('toggle-sidebar')">
        <span class="hamburger-icon">☰</span>
      </button>
      <router-link to="/" class="round-btn home-btn" title="首页">
        <span class="icon">🏠</span>
        <span class="btn-label">首页</span>
      </router-link>
    </div>

    <!-- 右侧：个人中心 + 退出登录 -->
    <div class="topbar-right">
      <!-- 个人中心按钮 -->
      <router-link to="/user-center" class="round-btn user-btn" title="个人中心">
        <span class="icon">👤</span>
        <span class="btn-label">个人中心</span>
      </router-link>

      <!-- 退出登录按钮 -->
      <button class="round-btn logout-btn" @click="handleLogout" title="退出登录">
        <span class="icon">🚪</span>
        <span class="btn-label">退出登录</span>
      </button>
    </div>
  </header>
</template>

<script setup>
// 脚本部分保持不变
import { ref } from 'vue'

const props = defineProps({
  user: { type: Object, required: true },
  breadcrumbs: { type: Array, default: () => [] },
  hasNotifications: { type: Boolean, default: false }
})

const emit = defineEmits(['toggle-sidebar', 'logout'])
const showUserDropdown = ref(false)

const toggleUserDropdown = () => { showUserDropdown.value = !showUserDropdown.value }
const closeDropdown = () => { showUserDropdown.value = false }
const handleLogout = () => { closeDropdown(); emit('logout') }
const handleAvatarError = (e) => {
  e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="40" height="40"%3E%3Ccircle cx="20" cy="20" r="20" fill="%234CAF50"/%3E%3Ctext x="20" y="26" text-anchor="middle" fill="white" font-size="16"%3E宠%3C/text%3E%3C/svg%3E'
}
</script>

<style scoped>
.topbar {
  height: var(--topbar-height);
  background-color: var(--color-bg-primary);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 var(--spacing-lg);
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
}

/* 左侧容器（汉堡菜单+首页按钮） */
.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg); /* 左侧按钮间距保持 */
}

/* 汉堡菜单按钮（移动端显示） */
.hamburger-btn {
  display: none;
  background: none;
  border: none;
  font-size: var(--font-size-2xl);
  cursor: pointer;
  padding: var(--spacing-sm);
  color: var(--color-text-secondary);
  transition: color var(--transition-fast);
}

.hamburger-btn:hover {
  color: var(--color-text-primary);
}

/* 圆形按钮样式（尺寸保持放大状态） */
.round-btn {
  position: relative;
  background: none;
  border: none;
  font-size: var(--font-size-2xl);
  cursor: pointer;
  height: 55px; /* 保持你原来的按钮高度 */
  /* 核心修改1：增大左右内边距，直接拓宽按钮横向空间 */
  padding: 0 20px; /* 替换成更大的固定值，或用 var(--spacing-2xl) */
  /* 核心修改2：设置最小宽度，确保按钮不会过窄 */
  min-width: 100px; /* 可根据需求调整，比如120/150px */
  border-radius: var(--radius-full); /* 保持椭圆形圆角 */
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
  text-decoration: none;
  gap: var(--spacing-sm);
  font-weight: var(--font-weight-medium);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

.round-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
}

/* 首页按钮（底色保持浅色调） */
.round-btn.home-btn {
  background-color: var(--color-success-light);
  color: var(--color-success);
  margin-left:20px;
}
.round-btn.home-btn:hover {
  background-color: var(--color-success);
  color: white;
}

/* 个人中心按钮（底色保持浅色调） */
.round-btn.user-btn {
  background-color: var(--color-info-light);
  color: var(--color-info);
}
.round-btn.user-btn:hover {
  background-color: var(--color-info);
  color: white;
}

/* 退出登录按钮 —— 核心：增加与个人中心的间距 */
.round-btn.logout-btn {
  background-color: var(--color-danger-light);
  color: var(--color-danger);
  margin-left:30px; /* 单独拉开与个人中心的距离 */
  margin-right:30px;
}
.round-btn.logout-btn:hover {
  background-color: var(--color-danger);
  color: white;
}

/* 按钮文字标签 —— 核心：字体改小 */
.btn-label {
  font-size: var(--font-size-sm); /* 字体调小（比之前的base更小） */
  font-weight: var(--font-weight-medium);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .hamburger-btn {
    display: block;
  }
  .btn-label {
    display: none; /* 移动端隐藏文字 */
  }
  .round-btn {
    height: 50px;
    padding: 0 var(--spacing-lg);
  }
  .round-btn.logout-btn {
    margin-left: var(--spacing-lg); /* 移动端间距适当缩小 */
  }
}
</style>
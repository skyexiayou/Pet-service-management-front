<template>
  <aside class="sidebar" :class="{ collapsed }">
    <!-- Logo 区域 -->
    <div class="sidebar-header">
      <div class="logo">
        <span class="logo-icon">🐾</span>
        <span v-if="!collapsed" class="logo-text">宠物服务管理系统</span>
      </div>
    </div>

    <!-- 菜单列表 -->
    <nav class="sidebar-nav">
      <ul class="menu-list">
        <li
            v-for="item in menuItems"
            :key="item.id"
            class="menu-item"
            :class="{ active: isActive(item.path) }"
        >
          <router-link :to="item.path" class="menu-link">
            <span class="menu-icon">{{ item.icon }}</span>
            <span v-if="!collapsed" class="menu-label">{{ item.label }}</span>
            <span v-if="item.badge && !collapsed" class="menu-badge">
              {{ item.badge }}
            </span>
          </router-link>
        </li>
      </ul>
    </nav>

    <!-- 折叠按钮 -->
    <button class="sidebar-toggle" @click="$emit('toggle')" :title="collapsed ? '展开侧边栏' : '收起侧边栏'">
      <span class="toggle-icon">{{ collapsed ? '▶' : '◀' }}</span>
    </button>
  </aside>
</template>

<script setup>
import { useRoute } from 'vue-router'

// 定义组件属性
defineProps({
  // 侧边栏是否折叠
  collapsed: {
    type: Boolean,
    default: false
  },
  // 菜单列表数据
  menuItems: {
    type: Array,
    required: true
  }
})

// 定义组件事件
defineEmits(['toggle'])

// 获取当前路由信息
const route = useRoute()

/**
 * 判断菜单是否为激活状态
 * @param {string} path - 菜单对应的路由路径
 * @returns {boolean} 是否激活
 */
const isActive = (path) => {
  // 精确匹配 或 子路由匹配（如 /medical/detail 匹配 /medical）
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
.sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background-color: var(--color-bg-primary);
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  transition: width var(--transition-base);
  z-index: var(--z-fixed);
}

.sidebar.collapsed {
  width: var(--sidebar-collapsed-width);
}

/* 侧边栏头部（Logo区域） */
.sidebar-header {
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  padding: 0 var(--spacing-lg);
  border-bottom: 1px solid var(--color-border);
}

.logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.logo-icon {
  font-size: var(--font-size-2xl);
}

/* 折叠时隐藏Logo文本 */
.collapsed .logo-text {
  display: none;
}

/* 侧边栏导航区域 */
.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-lg) 0;
}

.menu-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.menu-item {
  margin: 8px var(--spacing-md);
}

.menu-link {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: 12px;
  border-radius: var(--radius-lg);
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: all var(--transition-fast);
  position: relative;
}

/* 菜单hover效果 */
.menu-link:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

/* 激活菜单样式 */
.menu-item.active .menu-link {
  background-color: var(--color-success-light);
  color: var(--color-success);
  font-weight: var(--font-weight-medium);
}

/* 激活菜单左侧指示条 */
.menu-item.active .menu-link::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 60%;
  background-color: var(--color-success);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.menu-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0; /* 防止图标被压缩 */
}

.menu-label {
  flex: 1;
  white-space: nowrap; /* 防止文本换行 */
}

/* 菜单徽章（消息提示） */
.menu-badge {
  background-color: var(--color-danger);
  color: white;
  font-size: var(--font-size-xs);
  padding: 2px 6px;
  border-radius: var(--radius-full);
  min-width: 20px;
  text-align: center;
}

/* 折叠时隐藏菜单文本和徽章 */
.collapsed .menu-label,
.collapsed .menu-badge {
  display: none;
}

/* 侧边栏折叠按钮 */
.sidebar-toggle {
  margin: var(--spacing-md);
  padding: var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.sidebar-toggle:hover {
  background-color: var(--color-bg-tertiary);
}

.toggle-icon {
  font-size: var(--font-size-lg);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%); /* 默认隐藏 */
  }

  .sidebar:not(.collapsed) {
    transform: translateX(0); /* 展开时显示 */
  }
}
</style>
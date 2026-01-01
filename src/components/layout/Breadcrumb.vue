<template>
  <!-- 面包屑导航组件 -->
  <nav class="breadcrumb" aria-label="面包屑导航">
    <ol class="breadcrumb-list">
      <li
          v-for="(item, index) in items"
          :key="index"
          class="breadcrumb-item"
      >
        <!-- 可跳转的面包屑项 -->
        <router-link
            v-if="item.path && index < items.length - 1"
            :to="item.path"
            class="breadcrumb-link"
        >
          {{ item.label }}
        </router-link>
        <!-- 当前页面包屑项（不可跳转） -->
        <span v-else class="breadcrumb-current">{{ item.label }}</span>
        <!-- 分隔符（最后一项不显示） -->
        <span v-if="index < items.length - 1" class="breadcrumb-separator">/</span>
      </li>
    </ol>
  </nav>
</template>

<script setup>
// 定义组件属性：面包屑列表项
defineProps({
  items: {
    type: Array,
    default: () => [] // 默认空数组，避免渲染报错
  }
})
</script>

<style scoped>
/* 面包屑容器 */
.breadcrumb {
  padding: var(--spacing-sm) 0;
}

/* 面包屑列表 */
.breadcrumb-list {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

/* 单个面包屑项 */
.breadcrumb-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

/* 可跳转的面包屑链接 */
.breadcrumb-link {
  color: var(--color-text-secondary);
  text-decoration: none;
  font-size: var(--font-size-sm);
  transition: color var(--transition-fast);
}

.breadcrumb-link:hover {
  color: var(--color-primary);
}

/* 当前页面包屑文本 */
.breadcrumb-current {
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

/* 面包屑分隔符 */
.breadcrumb-separator {
  color: var(--color-text-tertiary);
  user-select: none; /* 禁止选中分隔符 */
}
</style>
/**
 * 商品图片本地存储工具
 * 使用localStorage存储商品图片的Base64数据（注意：localStorage容量有限，建议仅存储小尺寸缩略图）
 */

const PRODUCT_IMAGE_KEY_PREFIX = 'product_image_'

/**
 * 保存商品图片到localStorage
 * @param {number|string} productId - 商品ID（支持数字/字符串类型）
 * @param {string} imageBase64 - 图片的Base64编码（需包含data:image/xxx;base64,前缀）
 * @returns {boolean} 是否保存成功
 */
export const saveProductImage = (productId, imageBase64) => {
  // 基础参数校验
  if (!productId || !imageBase64 || !imageBase64.startsWith('data:image/')) {
    console.error('保存商品图片失败：商品ID为空或Base64格式无效');
    return false;
  }

  try {
    // 过滤商品ID非法字符，确保存储键唯一
    const validProductId = String(productId).replace(/\D/g, '');
    const key = `${PRODUCT_IMAGE_KEY_PREFIX}${validProductId}`;
    localStorage.setItem(key, imageBase64);
    return true;
  } catch (error) {
    console.error('保存商品图片失败:', error);
    // 处理localStorage容量超限
    if (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      console.warn('localStorage容量不足，无法保存图片（建议清理本地缓存或缩小图片尺寸）');
    }
    return false;
  }
}

/**
 * 从localStorage获取商品图片
 * @param {number|string} productId - 商品ID
 * @returns {string|null} 图片的Base64数据（无数据返回null）
 */
export const getProductImage = (productId) => {
  // 校验商品ID有效性
  if (!productId) return null;

  try {
    const validProductId = String(productId).replace(/\D/g, '');
    const key = `${PRODUCT_IMAGE_KEY_PREFIX}${validProductId}`;
    return localStorage.getItem(key) || null;
  } catch (error) {
    console.error('获取商品图片失败:', error);
    return null;
  }
}

/**
 * 从localStorage删除商品图片
 * @param {number|string} productId - 商品ID
 * @returns {boolean} 是否删除成功
 */
export const deleteProductImage = (productId) => {
  // 校验商品ID有效性
  if (!productId) return false;

  try {
    const validProductId = String(productId).replace(/\D/g, '');
    const key = `${PRODUCT_IMAGE_KEY_PREFIX}${validProductId}`;
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('删除商品图片失败:', error);
    return false;
  }
}

/**
 * 为商品列表添加本地存储的图片字段
 * @param {Array} products - 商品列表（需包含productId字段）
 * @returns {Array} 新增localImage字段的商品列表
 */
export const addImagesToProductList = (products) => {
  // 校验参数类型
  if (!Array.isArray(products)) {
    console.warn('添加商品图片失败：传入的不是有效数组');
    return [];
  }

  return products.map(product => {
    // 跳过无productId的商品项
    if (!product.productId) return product;

    const localImage = getProductImage(product.productId);
    return {
      ...product,
      localImage: localImage || null
    };
  });
}

/**
 * 压缩图片并转换为Base64（支持JPG/PNG/WebP格式）
 * @param {File} file - 图片文件（input[type=file]选中的文件）
 * @param {number} [maxWidth=800] - 图片最大宽度（高度等比例缩放）
 * @param {number} [quality=0.8] - 压缩质量（0-1，数值越小压缩率越高）
 * @returns {Promise<string>} 压缩后的Base64编码
 */
export const compressAndConvertToBase64 = (file, maxWidth = 800, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    // 校验文件有效性
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('请选择有效的图片文件（支持JPG/PNG/WebP格式）'));
      return;
    }

    // 限制压缩质量范围
    const validQuality = Math.max(0.1, Math.min(1, quality));

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      // 处理跨域图片（本地文件无需担心，仅做兼容）
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          // 计算等比例缩放后的尺寸
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          // 创建canvas进行压缩
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('浏览器不支持Canvas，无法压缩图片'));
            return;
          }

          // 绘制图片（清空画布，避免黑边）
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // 转换为Base64（优先使用WebP格式，体积更小）
          let mimeType = file.type;
          if (canvas.toDataURL('image/webp', validQuality).length > 0) {
            mimeType = 'image/webp'; // 兼容WebP的浏览器优先使用
          }

          const base64 = canvas.toDataURL(mimeType, validQuality);
          resolve(base64);
        } catch (err) {
          reject(new Error(`图片压缩失败：${err.message}`));
        }
      };

      img.onerror = () => reject(new Error('图片加载失败，请检查文件是否损坏'));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error('文件读取失败，请重新选择图片'));
    reader.readAsDataURL(file);
  });
}

/**
 * 清空所有商品图片缓存
 * @returns {number} 成功删除的图片数量
 */
export const clearAllProductImages = () => {
  let deletedCount = 0;
  try {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith(PRODUCT_IMAGE_KEY_PREFIX)) {
        localStorage.removeItem(key);
        deletedCount++;
      }
    });
    console.log(`成功清空${deletedCount}张商品图片缓存`);
  } catch (error) {
    console.error('清空商品图片缓存失败:', error);
  }
  return deletedCount;
}

// 导出默认对象（兼容按需导入和整体导入）
export default {
  saveProductImage,
  getProductImage,
  deleteProductImage,
  addImagesToProductList,
  compressAndConvertToBase64,
  clearAllProductImages
};
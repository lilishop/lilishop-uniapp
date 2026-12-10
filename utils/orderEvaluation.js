/**
 * 订单评价入口规则，复用服务端返回的商品评价状态。
 * @author Bulbasaur
 * @since 2026-11-19
 */

/**
 * 允许还原的无害中文全角标点实体映射（兼容历史已入库的 OWASP 转义内容，不还原任何 HTML 语法字符）。
 */
const SAFE_FULLWIDTH_PUNCTUATION = {
  ff01: '！',
  ff05: '％',
  ff08: '（',
  ff09: '）',
  ff0b: '＋',
  ff0c: '，',
  ff0d: '－',
  ff0e: '．',
  ff1a: '：',
  ff1b: '；',
  ff1f: '？',
  ff5e: '～',
  ffe5: '￥',
}

/**
 * 仅已完成且存在待评价商品的订单展示入口，虚拟商品与实物商品使用相同规则。
 * @param {object} order 订单信息
 * @param {Array} items 列表内商品或详情接口单独返回的商品
 * @returns {boolean} 是否可进入评价
 */
export function canEvaluateOrder(order, items = order?.orderItems) {
  return ['COMPLETED', 'COMPLETE'].includes(order?.orderStatus) &&
    Array.isArray(items) && items.some(item => item.commentStatus === 'UNFINISHED')
}

/**
 * 仅将白名单内的中文全角标点十六进制实体还原为原字符，避免历史评价显示 &#xff0c; 等乱码。
 * @param {string} text 原始文本
 * @returns {string} 还原后的安全文本
 */
export function decodeSafePunctuation(text) {
  if (typeof text !== 'string' || !text.includes('&#x')) {
    return typeof text === 'string' ? text : ''
  }
  return text.replace(/&#x([0-9a-fA-F]{4});/g, (match, hex) => {
    const safeChar = SAFE_FULLWIDTH_PUNCTUATION[hex.toLowerCase()]
    return safeChar || match
  })
}

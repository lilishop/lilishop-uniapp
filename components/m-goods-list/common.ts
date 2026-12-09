import { useStore } from '@/store'

/**
 * 商品列表公共逻辑（原 common.vue mixin）
 * 提供高亮搜索、unicode 转换、促销标签、导航跳转等通用方法
 */
export function useGoodsListCommon() {
  const store = useStore()

  const lightColor = store.getters.lightColor

  /**
   * 高亮显示搜索内容
   */
  const lightSearchStr = (keyword: string, str: string) => {
    if (!keyword) {
      return str
    } else {
      let unicodes = ''
      for (let i of Array.from(keyword)) {
        unicodes += unicode(i) + "|"
      }
      const rule = '(' + unicodes + ')'
      const reg = new RegExp(rule, 'gi')
      return str ? str.replace(reg, (matchValue) =>
        `<span style="color:${lightColor}">${matchValue}</span>`
      ) : ''
    }
  }

  /**
   * 转换为 unicode
   */
  const unicode = (str: string) => {
    var value = ''
    for (var i = 0; i < str.length; i++) {
      value += '\\u' + leftZero4(String(parseInt(str.charCodeAt(i).toString(16))))
    }
    return value
  }

  const leftZero4 = (str: string) => {
    if (str != null && str != '' && str != 'undefined') {
      if (str.length == 2) {
        return '00' + str
      }
    }
    return str
  }

  /**
   * 数据去重 只显示一次 减免 劵等
   */
  const getPromotion = (item: any) => {
    if (item.promotionMap) {
      let array: string[] = []
      Object.keys(item.promotionMap).forEach((child) => {
        if (!array.includes(child.split("-")[0])) {
          array.push(child.split("-")[0])
        }
      })
      return array
    }
  }

  /**
   * 构造商品详情页跳转路径，供点击回调与原生 navigator 复用
   */
  const getDetailUrl = (item: any) => {
    if (!item) return ''
    const skuId = item.id ?? item.skuId ?? ''
    const goodsId = item.goodsId ?? ''
    if (!skuId && !goodsId) return ''
    return `/pages/product/goods?id=${encodeURIComponent(String(skuId))}&goodsId=${encodeURIComponent(String(goodsId))}`
  }

  let lastDetailNavAt = 0

  /**
   * 跳转到商品详情（补齐参数兜底、350ms 防重复跳转与页面栈满时的 redirectTo 兜底）
   */
  const navigateToDetailPage = (item: any) => {
    if (!item) return
    const now = Date.now()
    if (now - lastDetailNavAt < 350) return
    lastDetailNavAt = now

    const url = getDetailUrl(item)
    if (!url) {
      console.warn('[m-goods-list] 商品缺少 id 与 goodsId，无法跳转详情', item)
      return
    }
    uni.navigateTo({
      url,
      fail: (err) => {
        console.warn('[m-goods-list] navigateTo 跳转商品详情失败，尝试 redirectTo:', url, err)
        uni.redirectTo({
          url,
          fail: (err2) => {
            console.warn('[m-goods-list] redirectTo 跳转商品详情失败:', url, err2)
          },
        })
      },
    })
  }

  /**
   * 跳转到店铺详情
   */
  const navigateToStoreDetailPage = (item: any) => {
    uni.navigateTo({
      url: `/pages/product/shopPage?id=${item.storeId}`,
    })
  }

  return {
    lightSearchStr,
    getPromotion,
    getDetailUrl,
    navigateToDetailPage,
    navigateToStoreDetailPage,
  }
}

/**
 * Vue 实例自定义属性扩展声明（独立模块增强，避免覆盖 vue 原生导出）。
 *
 * @author Bulbasaur
 * @since 2026-12-05
 */

declare module 'vue' {
  interface ComponentCustomProperties {
    $u?: Record<string, any>;
    $lightColor?: string;
    $mainColor?: string;
    $options?: Record<string, any>;
    $store?: any;
  }
}

export {};

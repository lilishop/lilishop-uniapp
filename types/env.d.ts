/**
 * lilishop-uniapp 全局环境、uni-app 生命周期、静态资源与公共模块环境声明
 * 仅用于 vue-tsc 静态类型检查，不参与 HBuilderX / Vite 运行时打包。
 *
 * @author Bulbasaur
 * @since 2026-12-05
 */

/// <reference types="@dcloudio/types" />

interface ImportMetaEnv {
  readonly VITE_AMAP_KEY?: string;
  readonly VITE_AMAP_SECURITY_CODE?: string;
  readonly VITE_BUYER_API?: string;
  readonly VITE_COMMON_API?: string;
  readonly VITE_IM_API?: string;
  readonly [key: string]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const wx: any;
declare const my: any;
declare const tt: any;
declare const qq: any;
declare const weex: any;
declare const WeixinJSBridge: any;
declare function requirePlugin(name: string): any;

interface Plus {
  globalEvent?: {
    addEventListener(event: string, listener: (e: any) => void): void;
    removeEventListener?(event: string, listener: (e: any) => void): void;
  };
  [key: string]: any;
}

interface PlusAndroidClassObject {
  new (...args: any[]): any;
  [key: string]: any;
}

interface PlusAndroidInstanceObject {
  [key: string]: any;
}

interface PlusIos {
  import?(className: string): any;
  [key: string]: any;
}

interface PlusRuntime {
  launchApplication(appInf: any, errorCB?: (result: any) => void): void;
}

interface PlusWebviewWebviewStyles {
  top?: string | number;
  bottom?: string | number;
}

declare namespace Page {
  interface PageInstance<D extends AnyObject = AnyObject, T extends AnyObject = {}> {
    options?: Record<string, any>;
    __page__?: Record<string, any>;
    [key: string]: any;
  }
}

declare namespace UniNamespace {
  interface Uni {
    $u?: Record<string, any>;
    $emit(eventName: string, param?: any): void;
    $on(eventName: string, callback: (result: any) => void): void;
    $once(eventName: string, callback: (result: any) => void): void;
    $off(eventName?: string | string[], callback?: (result: any) => void): void;
  }

  interface CanvasToTempFilePathOptions {
    canvas?: any;
    canvasId?: string;
  }

  interface UserInfo {
    unionId?: string;
    unionid?: string;
    [key: string]: any;
  }

  interface LoginRes {
    authResult?: any;
    [key: string]: any;
  }

  interface NodesRef {
    fields(fields: any, callback?: (result: any) => void): SelectorQuery;
  }
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, any>, Record<string, any>, any>;
  export default component;
}

declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.jpeg' {
  const src: string;
  export default src;
}
declare module '*.gif' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}
declare module '*.webp' {
  const src: string;
  export default src;
}
declare module '*.mp3' {
  const src: string;
  export default src;
}

declare module '@dcloudio/uni-app' {
  export function onLaunch(hook: (options?: any) => void): void;
  export function onLoad(hook: (query?: Record<string, any>) => void): void;
  export function onShow(hook: (options?: any) => void): void;
  export function onReady(hook: () => void): void;
  export function onHide(hook: () => void): void;
  export function onUnload(hook: () => void): void;
  export function onResize(hook: (options?: any) => void): void;
  export function onPullDownRefresh(hook: () => void): void;
  export function onReachBottom(hook: () => void): void;
  export function onPageScroll(hook: (options?: { scrollTop: number }) => void): void;
  export function onTabItemTap(hook: (options?: any) => void): void;
  export function onShareAppMessage(hook: (options?: any) => Record<string, any> | void): void;
  export function onShareTimeline(hook: () => Record<string, any> | void): void;
  export function onAddToFavorites(hook: (options?: any) => Record<string, any> | void): void;
  export function onNavigationBarButtonTap(hook: (options?: any) => void): void;
  export function onNavigationBarSearchInputChanged(hook: (options?: any) => void): void;
  export function onNavigationBarSearchInputConfirmed(hook: (options?: any) => void): void;
  export function onNavigationBarSearchInputClicked(hook: () => void): void;
  export function onBackPress(hook: (options?: { from: 'backbutton' | 'navigateBack' }) => boolean | void): void;
  export function onInit(hook: (query?: Record<string, any>) => void): void;
  export function onError(hook: (error: string) => void): void;
}

declare module '@/utils/request' {
  export interface UniHttpResponse<T = any> {
    statusCode?: number;
    data: {
      success?: boolean;
      code?: number;
      message?: string;
      result?: T;
      [key: string]: any;
    };
    header?: Record<string, any>;
    [key: string]: any;
  }
  export interface UniHttpClient {
    request<T = any>(config: Record<string, any>): Promise<UniHttpResponse<T>>;
    get<T = any>(url: string, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    post<T = any>(url: string, data?: any, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    put<T = any>(url: string, data?: any, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    delete<T = any>(url: string, data?: any, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    upload<T = any>(url: string, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    download<T = any>(url: string, config?: Record<string, any>): Promise<UniHttpResponse<T>>;
    config: Record<string, any>;
    interceptors: Record<string, any>;
  }
  export const http: UniHttpClient;
  export const Method: {
    readonly GET: 'GET';
    readonly POST: 'POST';
    readonly PUT: 'PUT';
    readonly DELETE: 'DELETE';
  };
}

declare module '@/utils/request.js' {
  export * from '@/utils/request';
}

declare module '@/lib/request/index.js' {
  import type { UniHttpClient } from '@/utils/request';
  const Request: { new (config?: Record<string, any>): UniHttpClient };
  export default Request;
}

declare module '@/lib/request' {
  export { default } from '@/lib/request/index.js';
}

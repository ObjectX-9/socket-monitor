// Chrome Extension API 全局类型声明

declare global {
  const chrome: {
    runtime: {
      sendMessage: (message: any) => Promise<any>;
      onMessage: {
        addListener: (callback: (message: any, sender: any, sendResponse: (response: any) => void) => boolean | void) => void;
        removeListener: (callback: any) => void;
      };
      onInstalled: {
        addListener: (callback: () => void) => void;
      };
      onStartup: {
        addListener: (callback: () => void) => void;
      };
      getURL: (path: string) => string;
      id: string;
    };
    storage: {
      local: {
        get: (keys: string[] | string) => Promise<any>;
        set: (items: Record<string, any>) => Promise<void>;
      };
    };
    tabs: {
      create: (createProperties: { url: string }) => void;
      Tab?: {
        id?: number;
        url?: string;
        title?: string;
      };
    };
    downloads: {
      download: (options: {
        url: string;
        filename: string;
        saveAs?: boolean;
      }) => void;
    };
  };
  
  interface Window {
    chrome: typeof chrome;
  }
}

export {}; 
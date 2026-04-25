import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

type BootstrapWindow = Window & {
  bootstrap?: {
    Tooltip?: {
      getOrCreateInstance(element: Element): unknown;
    };
  };
  Helpers?: {
    update?: () => void;
    toggleCollapsed?: (animate?: boolean) => void;
    isSmallScreen?: () => boolean;
    setCollapsed?: (collapsed: boolean, animate?: boolean) => void;
  };
};

@Injectable({ providedIn: 'root' })
export class AdminTemplateService {
  private readonly document = inject(DOCUMENT);
  private readonly win = this.document.defaultView as BootstrapWindow | null;

  refreshLayout(): void {
    queueMicrotask(() => {
      this.win?.Helpers?.update?.();
      this.initializeTooltips();
    });
  }

  toggleSidebar(): void {
    this.win?.Helpers?.toggleCollapsed?.();
  }

  closeSidebarOnMobile(): void {
    if (this.win?.Helpers?.isSmallScreen?.()) {
      this.win.Helpers.setCollapsed?.(true, false);
    }
  }

  private initializeTooltips(): void {
    const tooltipApi = this.win?.bootstrap?.Tooltip;
    if (!tooltipApi) {
      return;
    }

    this.document
      .querySelectorAll('[data-bs-toggle="tooltip"]')
      .forEach((element) => tooltipApi.getOrCreateInstance(element));
  }
}

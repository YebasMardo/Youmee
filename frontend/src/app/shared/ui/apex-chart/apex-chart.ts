import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
} from '@angular/core';

/** Minimal view of the global ApexCharts script (served from /admin/assets/plugins/apexchart). */
interface ApexInstance {
  render(): Promise<void>;
  updateOptions(options: object): void;
  destroy(): void;
}
declare global {
  interface Window {
    ApexCharts?: new (el: Element, options: object) => ApexInstance;
  }
}

const SCRIPT_SRC = 'admin/assets/plugins/apexchart/apexcharts.min.js';
let loading: Promise<void> | null = null;

const loadApex = (): Promise<void> =>
  (loading ??= new Promise((resolve, reject) => {
    if (window.ApexCharts) return resolve();
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error('ApexCharts failed to load'));
    };
    document.head.appendChild(script);
  }));

/** `<app-apex-chart [options]="...">`: renders (and re-renders) an ApexCharts chart. */
@Component({
  selector: 'app-apex-chart',
  template: '',
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApexChart implements OnDestroy {
  readonly options = input.required<object>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private chart: ApexInstance | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      const options = this.options();
      loadApex()
        .then(() => {
          if (this.destroyed || !window.ApexCharts) return;
          if (this.chart) return this.chart.updateOptions(options);
          this.chart = new window.ApexCharts(this.el, options);
          void this.chart.render();
        })
        .catch(() => undefined);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.chart?.destroy();
  }
}

import { simulateSeries } from './simulation';
import type { SimulationConfig } from './simulation';

self.onmessage = ({ data }: MessageEvent<SimulationConfig>) => {
  let lastUpdate = -Infinity;
  for (const report of simulateSeries(data)) {
    const now = performance.now();
    if (report.done || now - lastUpdate >= 250) {
      postMessage(report);
      lastUpdate = now;
    }
  }
};

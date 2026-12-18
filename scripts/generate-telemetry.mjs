import {
  getTelemetryData,
  renderCommitPulse,
  renderEventHorizon,
  renderTelemetryPayload,
} from './lib/telemetry.mjs';

const data = await getTelemetryData();

renderTelemetryPayload(data);
renderEventHorizon(data);
renderCommitPulse(data);

console.log('telemetry-payload.svg, event-horizon.svg e commit-pulse.svg atualizados:', data);

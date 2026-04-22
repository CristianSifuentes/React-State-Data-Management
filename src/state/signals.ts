import { computed, signal } from '@preact/signals-react';

// Signals are tiny reactive atoms. Components that read these signals re-render granularly.
export const activeUsers = signal(124);
export const errorRate = signal(0.015);
export const deployRegion = signal<'us-east' | 'eu-west' | 'ap-south'>('us-east');

// computed() derives state without useMemo/useEffect wiring in components.
export const healthScore = computed(() => {
  const userScore = Math.min(activeUsers.value / 150, 1) * 60;
  const reliabilityScore = Math.max((0.03 - errorRate.value) / 0.03, 0) * 40;
  return Math.round(userScore + reliabilityScore);
});

// Keep the daily module's optional progression write lazy while isolating the
// shared daily helpers from the progression engine's dependency graph.
export { recordDailyCompletion } from './arcadeProgression';

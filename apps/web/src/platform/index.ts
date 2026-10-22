// App-level access to the device platform (WS-09). See README.md in this folder.

export { PlatformLoader, appPlatform, getPlatform, type PlatformSnapshot, type WebPlatform } from "./platform.js";
export {
  PlatformProvider,
  type SettingHandle,
  useLearnerState,
  usePlatform,
  usePlatformReady,
  useSetting,
} from "./PlatformProvider.js";
export { notifySettingsChanged, onSettingsChanged, readSetting, writeSetting } from "./settings.js";
export {
  DAILY_MINUTES,
  DEFAULT_PROFILE,
  GOALS,
  type Goal,
  INTERESTS,
  type Interest,
  type LearnerProfile,
  LearnerProfileSchema,
  PROFILE_KEY,
} from "./profile.js";
export { getAIClient, getHighVolumeClients, translateText } from "./ai.js";

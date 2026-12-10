import { SoundscapeKey } from "../../shared/soundscapes";

export type Data = {
  minutes: number; // 0 = open-ended
  sound: SoundscapeKey | null;
  volume: number;
  compact: boolean;
};

export const defaultData: Data = {
  minutes: 25,
  sound: null,
  volume: 0.5,
  compact: false,
};

export const PRESETS = [15, 25, 50, 90, 0];

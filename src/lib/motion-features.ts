import { domMax } from "motion/react";

/**
 * All Motion features: animations, variants, exit animations, gestures, drag,
 * and layout animations. `$/lib/motion` loads this file with a dynamic import.
 * If the app does not use drag or layout animations, use `domAnimation`
 * instead: its chunk is about 15 KB smaller.
 */
export const motionFeatures = domMax;

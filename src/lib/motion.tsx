import { LazyMotion, MotionConfig } from "motion/react";

import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

// The animation features load in a separate chunk after the first render, so
// they do not make the initial bundle larger.
const loadFeatures = () => import("./motion-features").then((module) => module.motionFeatures);

/**
 * Configures Motion (https://motion.dev/docs/react) for the app:
 * - `reducedMotion="user"`: when the operating system has "Reduce motion" on,
 *   Motion does not animate transforms and layout. It still animates opacity
 *   and colors.
 * - `LazyMotion` with `strict`: animate with `m` from `motion/react-m`, not with
 *   `motion` from `motion/react`. `motion` adds about 30 KB to the initial
 *   bundle, and in strict mode it throws an error.
 */
export const MotionProvider: ParentComponent = ({ children }) => (
	<MotionConfig reducedMotion="user">
		<LazyMotion features={loadFeatures} strict>
			{children}
		</LazyMotion>
	</MotionConfig>
);
MotionProvider.displayName = displayName(MotionProvider);

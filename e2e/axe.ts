import { AxeBuilder } from "@axe-core/playwright";
import { type Page, expect } from "@playwright/test";

/**
 * Fails when axe finds accessibility problems on the page in its current
 * state. Call it after each state that a test makes, for example after a
 * dialog opens.
 */
export async function expectNoAxeViolations(page: Page) {
	// Wait for CSS transitions and animations (for example, a button that
	// changes color when a menu opens). Axe can measure a color in the middle
	// of a transition and then report a false contrast problem.
	await page.waitForFunction(() =>
		document.getAnimations().every((animation) => animation.playState !== "running"),
	);
	const { violations } = await new AxeBuilder({ page }).analyze();

	// Show the rule, the problem, and the elements in the failure message.
	expect(
		violations.map(({ id, help, nodes }) => ({
			id,
			help,
			targets: nodes.map(({ target }) => target.join(" ")),
		})),
	).toEqual([]);
}

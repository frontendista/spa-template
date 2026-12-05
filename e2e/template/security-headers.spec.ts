import { expect, test } from "@playwright/test";

declare global {
	interface Window {
		cspViolations: string[];
	}
}

// The Content Security Policy is enforced (see vercel.json). The browser blocks
// what the policy does not allow, so this test makes sure that the app obeys it.
test("user opens pages without Content Security Policy violations", async ({ page }) => {
	await page.addInitScript(() => {
		window.cspViolations = [];
		document.addEventListener("securitypolicyviolation", (event) => {
			window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`);
		});
	});
	// The browser writes invalid policies and unknown directives or features to
	// the console.
	const policyWarnings: string[] = [];
	page.on("console", (message) => {
		if (/content security policy|permissions-policy/i.test(message.text())) {
			policyWarnings.push(message.text());
		}
	});

	const response = await page.goto("/this-page-does-not-exist");
	expect(response?.headers()).toHaveProperty("content-security-policy");
	await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

	await page.getByRole("link", { name: "Go to the home page" }).click();
	await expect(page).toHaveURL("/");
	await expect(page.getByRole("main")).toBeAttached();

	expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
	expect(policyWarnings).toEqual([]);
});

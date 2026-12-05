// Generates the favicons, app icons, and Open Graph image in `public/`.
// Sources: `public/icon.svg` and `scripts/og-image.html`.
// Run: `pnpm generate-icons`. Needs the Playwright Chromium browser
// (`pnpm exec playwright install chromium`). Commit the generated files.
import { readFile, writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const publicDir = new URL("../public/", import.meta.url);
// Background of the icons that need a solid background (maskable icon, Apple
// touch icon). Use the color of the logo, not the theme color: the theme color
// is the page background.
const background = "#0f172a";

const iconSvg = await readFile(new URL("icon.svg", publicDir), "utf8");
const iconDataUrl = `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString("base64")}`;
const ogHtml = await readFile(new URL("og-image.html", import.meta.url), "utf8");

const browser = await chromium.launch();
const page = await browser.newPage();

/**
 * Renders the icon as a square PNG.
 * `scale` is the icon size relative to the image. `fill` adds a solid background.
 */
async function renderIcon(size, { scale = 1, fill = false } = {}) {
	await page.setViewportSize({
		width: size,
		height: size,
	});
	await page.setContent(`<!doctype html>
		<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${fill ? background : "transparent"}">
			<img src="${iconDataUrl}" style="width:${size * scale}px;height:${size * scale}px">
		</body>`);
	return page.screenshot({ omitBackground: !fill });
}

/** Builds an ICO file that contains PNG images (supported by all current browsers). */
function toIco(images) {
	const header = Buffer.alloc(6);
	header.writeUInt16LE(0, 0); // Reserved
	header.writeUInt16LE(1, 2); // Type: icon
	header.writeUInt16LE(images.length, 4);

	let offset = 6 + images.length * 16;
	const entries = images.map(({ size, png }) => {
		const entry = Buffer.alloc(16);
		entry.writeUInt8(size >= 256 ? 0 : size, 0); // Width (0 means 256)
		entry.writeUInt8(size >= 256 ? 0 : size, 1); // Height
		entry.writeUInt8(0, 2); // Colors in the palette
		entry.writeUInt8(0, 3); // Reserved
		entry.writeUInt16LE(1, 4); // Color planes
		entry.writeUInt16LE(32, 6); // Bits per pixel
		entry.writeUInt32LE(png.length, 8);
		entry.writeUInt32LE(offset, 12);
		offset += png.length;
		return entry;
	});

	return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)]);
}

const outputs = {
	// Browsers that do not use icon.svg, and requests for /favicon.ico.
	"favicon.ico": toIco([
		{
			size: 16,
			png: await renderIcon(16),
		},
		{
			size: 32,
			png: await renderIcon(32),
		},
		{
			size: 48,
			png: await renderIcon(48),
		},
	]),
	// iOS home screen. iOS adds the rounded corners, so the image is a full square.
	"apple-touch-icon.png": await renderIcon(180, { fill: true }),
	// Web app manifest icons.
	"icon-192.png": await renderIcon(192),
	"icon-512.png": await renderIcon(512),
	// Android crops maskable icons to a shape. Keep the logo inside the safe zone.
	"icon-maskable-512.png": await renderIcon(512, {
		scale: 0.7,
		fill: true,
	}),
};

await page.setViewportSize({
	width: 1200,
	height: 630,
});
await page.setContent(ogHtml.replaceAll("{{ICON}}", iconDataUrl));
outputs["og-image.png"] = await page.screenshot();

await browser.close();

for (const [name, data] of Object.entries(outputs)) {
	await writeFile(new URL(name, publicDir), data);
	console.log(`public/${name}`);
}

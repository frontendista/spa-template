/// <reference types="@testing-library/jest-dom/vitest" />
import { cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import { afterEach, expect } from "vitest";

// Adds the DOM matchers, for example `toBeInTheDocument()`. The reference on
// line 1 adds their types to `expect`.
expect.extend(matchers);

// Vitest globals are off, so remove rendered components after each test here.
afterEach(() => {
	cleanup();
});

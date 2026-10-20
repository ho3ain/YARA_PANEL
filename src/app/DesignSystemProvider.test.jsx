import { render, screen, fireEvent } from "@testing-library/react";

import DesignSystemProvider, {
  useThemeMode,
  THEME_MODE_STORAGE_KEY,
} from "./DesignSystemProvider";
import { getYaraTheme } from "../theme";

function ModeProbe() {
  const { mode, resolvedMode, setMode } = useThemeMode();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolvedMode}</span>
      <button type="button" onClick={() => setMode("dark")}>
        set-dark
      </button>
      <button type="button" onClick={() => setMode("light")}>
        set-light
      </button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
});

test("defaults to the system preference (light here)", () => {
  render(
    <DesignSystemProvider>
      <ModeProbe />
    </DesignSystemProvider>,
  );
  expect(screen.getByTestId("mode")).toHaveTextContent("system");
  expect(screen.getByTestId("resolved")).toHaveTextContent("light");
});

test("persists an explicit dark choice and reflects it on <html>", () => {
  render(
    <DesignSystemProvider>
      <ModeProbe />
    </DesignSystemProvider>,
  );

  fireEvent.click(screen.getByText("set-dark"));

  expect(screen.getByTestId("mode")).toHaveTextContent("dark");
  expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
  expect(window.localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
});

test("restores the stored preference on mount", () => {
  window.localStorage.setItem(THEME_MODE_STORAGE_KEY, "dark");
  render(
    <DesignSystemProvider>
      <ModeProbe />
    </DesignSystemProvider>,
  );
  expect(screen.getByTestId("mode")).toHaveTextContent("dark");
  expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
});

test("dark theme is a deep-teal hierarchy, never pure black, in Estedad", () => {
  const dark = getYaraTheme("dark");
  expect(dark.palette.mode).toBe("dark");
  expect(dark.palette.background.default).toBe("#0b2623");
  expect(dark.palette.background.paper).not.toBe("#000000");
  expect(dark.typography.fontFamily).toContain("Estedad");
  expect(dark.typography.button.letterSpacing).toBe(0);
  expect(dark.typography.button.textTransform).toBe("none");

  const light = getYaraTheme("light");
  expect(light.palette.primary.main).toBe("#174a46");
  expect(light.palette.background.default).toBe("#f6f5f0");
});

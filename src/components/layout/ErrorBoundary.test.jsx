import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ErrorBoundary from "./ErrorBoundary";

function Bomb({ explode }) {
  if (explode) throw new Error("boom");
  return <p data-testid="fine">fine</p>;
}

describe("ErrorBoundary (shell resilience)", () => {
  let consoleError;

  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("a crashed child renders the honest recovery state, not a white page", async () => {
    render(
      <ErrorBoundary>
        <Bomb explode />
      </ErrorBoundary>,
    );

    expect(screen.getByText("خطای غیرمنتظره")).toBeInTheDocument();
    expect(screen.getByText("تلاش مجدد")).toBeInTheDocument();
  });

  it("retry resets the boundary and re-renders children", async () => {
    let explode = true;
    const { rerender } = render(
      <ErrorBoundary>
        <Bomb explode={explode} />
      </ErrorBoundary>,
    );

    expect(screen.getByText("خطای غیرمنتظره")).toBeInTheDocument();

    explode = false;
    rerender(
      <ErrorBoundary>
        <Bomb explode={explode} />
      </ErrorBoundary>,
    );
    await userEvent.click(screen.getByText("تلاش مجدد"));

    expect(screen.getByTestId("fine")).toBeInTheDocument();
  });

  it("healthy children pass through untouched", () => {
    render(
      <ErrorBoundary>
        <Bomb explode={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId("fine")).toBeInTheDocument();
  });
});

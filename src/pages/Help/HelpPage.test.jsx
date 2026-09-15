import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import HelpPage from "./HelpPage";

/**
 * OPS-123.7 — the Help page must offer REAL resources only: the API docs
 * served by the configured backend origin, the actual production doc paths,
 * and the deployed version. No «به‌زودی», no '#', no invented contacts.
 */
describe("HelpPage (OPS-123.7)", () => {
  it("links the interactive API contract on the configured API origin", () => {
    render(
      <MemoryRouter>
        <HelpPage />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: /مستندات تعاملی API/ });
    expect(link).toHaveAttribute(
      "href",
      `${process.env.REACT_APP_API_URL.replace(/\/+$/, "")}/api/docs`,
    );
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("lists the real operator documentation paths and the panel version", () => {
    render(
      <MemoryRouter>
        <HelpPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText(/PRODUCTION-RUNBOOK\.md/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/OBSERVABILITY-RUNBOOK\.md/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/DATA-RETENTION\.md/).length).toBeGreaterThan(0);
    expect(screen.getByText(/0\.1\.0/)).toBeInTheDocument();
  });

  it("states where support channels live instead of inventing an address", () => {
    render(
      <MemoryRouter>
        <HelpPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/نشانی‌ای جعل نمی‌شود/)).toBeInTheDocument();
    expect(screen.queryByText(/@example\.com/)).not.toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";

import AuthShell from "./AuthShell";

describe("AuthShell decorative branding", () => {
  it("renders a quiet Yara wordmark without using the placeholder React PNG", () => {
    render(
      <AuthShell panelTitle="پنل" panelText="توضیح" formTitle="ورود">
        <div>فرم</div>
      </AuthShell>,
    );

    const watermark = screen.getByText("YARA");
    expect(watermark).toBeInTheDocument();
    expect(watermark.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

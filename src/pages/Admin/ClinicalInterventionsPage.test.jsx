import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ClinicalInterventionsPage from "./ClinicalInterventionsPage";

jest.mock("../../auth/access", () => ({
  usePermission: () => true,
}));

jest.mock("../../api/serviceEcosystemApi", () => ({
  listInterventions: jest.fn().mockResolvedValue([
    {
      code: "INT-WOUND-DEBRIDE",
      name_fa: "دبریدمان و پانسمان تخصصی زخم‌های مزمن",
      name_en: "Advanced Wound Care",
      category: "NURSING",
      authorized_profession_codes: ["PR-NUR", "PR-MED"],
      clinical_guideline_ref: "Wound Healing 2024",
    },
  ]),
  upsertIntervention: jest.fn().mockResolvedValue({}),
}));

describe("ClinicalInterventionsPage Unit Test", () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  it("renders page header and action buttons", async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ClinicalInterventionsPage />
      </QueryClientProvider>
    );

    expect(
      screen.getByText("کاتالوگ اقدامات و پروسیجرهای بالینی (Clinical Interventions)")
    ).toBeInTheDocument();
    expect(screen.getByText("اقدام بالینی جدید")).toBeInTheDocument();
  });
});

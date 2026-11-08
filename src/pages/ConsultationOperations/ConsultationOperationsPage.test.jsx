import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ConsultationOperationsPage from "./ConsultationOperationsPage";

jest.mock("../../api/consultationOperationsApi", () => ({
  operationsHealth: jest.fn(async () => ({ database: "up", blocked_integrations: 11 })),
  operationsIntegrations: jest.fn(async () => ({ items: [] })),
  operationsCatalog: jest.fn(async () => ({ topics: [], intents: [] })),
  approveCatalogItem: jest.fn(),
  pendingLifecycleNotices: jest.fn(async () => ({ items: [] })),
  notificationTemplates: jest.fn(async () => ({ items: [] })),
  createNotificationTemplate: jest.fn(),
  approveNotificationTemplate: jest.fn(),
  dispatchLifecycleNotifications: jest.fn(),
  backupDrills: jest.fn(async () => ({ items: [] })),
  recordBackupDrill: jest.fn(),
  walletHolds: jest.fn(async () => ({ items: [] })),
  expireSubscriptions: jest.fn(),
  commercePolicies: jest.fn(async () => []),
  commercePlans: jest.fn(async () => []),
  commerceIncidents: jest.fn(async () => ({ items: [] })),
  commerceSettlementRuns: jest.fn(async () => ({ items: [] })),
  commerceOpsSummary: jest.fn(async () => ({})),
  commerceAdminActionLogs: jest.fn(async () => ({ items: [] })),
}));

function wrap(ui) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

describe("ConsultationOperationsPage", () => {
  it("renders the 17 launch-readiness operations tabs and the honest verdict", async () => {
    render(wrap(<ConsultationOperationsPage />));
    expect(await screen.findByTestId("consultation-operations-page")).toBeInTheDocument();
    expect(screen.getByText(/CONDITIONALLY READY/)).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(17);
    expect(screen.getByText(/مرکز عملیات YARA/)).toBeInTheDocument();
  });
});

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminSegmentsPage from "./AdminSegmentsPage";
import AdminJourneysPage from "./AdminJourneysPage";
import AdminCampaignsPage from "./AdminCampaignsPage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../../testUtils/renderWithAuth";
import * as contentAdminApi from "../../../api/contentAdminApi";

jest.mock("../../../api/contentAdminApi");

const anAdmin = () =>
  aPharmacistUser({ role: "admin", permissions: ["admin.overview.read"] });

const SEGMENTS = {
  items: [
    { id: "seg-1", slug: "newcomers", name: "کاربران تازه", enabled: true },
    { id: "seg-2", slug: "chronic", name: "بیماران مزمن", enabled: false },
  ],
  total: 2,
  page: 1,
  per_page: 20,
};

const SEGMENT_DETAIL = {
  segment: {
    id: "seg-1",
    slug: "newcomers",
    name: "کاربران تازه",
    rule: { fact: "ROLE", value: { roles: ["patient"] } },
  },
  estimate: { estimated_count: 10, breakdown: [], warnings: [] },
  usage: { articles: 2, campaigns: 1 },
};

const JOURNEYS = [
  { id: "j-1", slug: "bp-journey", name: "سفر فشار خون", status: "DRAFT", language: "fa" },
];

const JOURNEY_DETAIL = {
  journey: { id: "j-1", slug: "bp-journey", name: "سفر فشار خون", status: "DRAFT", language: "fa", description: "" },
  steps: [
    { id: "st-1", day_offset: 1, title: "شروع", kind: "ARTICLE", sort_order: 0 },
    { id: "st-2", day_offset: 7, title: "پیگیری", kind: "REMINDER", sort_order: 1 },
  ],
};

const CAMPAIGNS = {
  items: [
    {
      id: "c-1",
      slug: "flu-shot",
      name: "کمپین واکسن آنفلوانزا",
      status: "READY",
      placement: "HOME_CARD",
    },
  ],
  total: 1,
  page: 1,
  per_page: 20,
};

const CAMPAIGN_DETAIL = {
  campaign: {
    id: "c-1",
    slug: "flu-shot",
    name: "کمپین واکسن آنفلوانزا",
    status: "READY",
    placement: "HOME_CARD",
    objective: "افزایش پوشش واکسن",
  },
  audience: [],
  estimate: { estimated_count: 7, breakdown: [], warnings: [] },
  activation: { ready: false, blockers: ["window_not_set"] },
};

const LIMITS = {
  max_rule_depth: 6,
  max_group_size: 12,
  max_predicates: 24,
  facts_supported: ["ROLE", "AGE"],
  facts_not_supported: [],
};

beforeEach(() => {
  contentAdminApi.listAdminSegments.mockResolvedValue({ data: SEGMENTS });
  contentAdminApi.getAdminSegment.mockResolvedValue({ data: SEGMENT_DETAIL });
  contentAdminApi.listAdminJourneys.mockResolvedValue({ data: JOURNEYS });
  contentAdminApi.getAdminJourney.mockResolvedValue({ data: JOURNEY_DETAIL });
  contentAdminApi.listAdminCampaigns.mockResolvedValue({ data: CAMPAIGNS });
  contentAdminApi.getAdminCampaign.mockResolvedValue({ data: CAMPAIGN_DETAIL });
  contentAdminApi.getAdminTaxonomyLimits.mockResolvedValue({ data: LIMITS });
});

describe("AdminSegmentsPage (OPS-092)", () => {
  it("lists server-paged segments and opens the estimate drawer", async () => {
    renderWithAuth(<AdminSegmentsPage />, { user: anAdmin() });
    expect(await screen.findByText("کاربران تازه")).toBeInTheDocument();
    expect(contentAdminApi.listAdminSegments).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, perPage: 20 }),
    );

    await userEvent.click(screen.getAllByText("کاربران تازه")[0]);
    expect(await screen.findByText(/۱۰ نفر/)).toBeInTheDocument();
    expect(screen.getByText(/ارجاع‌ها: ۲ مقاله/)).toBeInTheDocument();
  });

  it("serializes the builder into the EXACT backend DSL (pure serializer)", async () => {
    const { serializeSimpleRule, parseLeafValue, leaf } =
      require("./audienceDsl");
    // 0 leaves → nothing to send
    expect(serializeSimpleRule("AND", [])).toBeNull();
    // 1 leaf → the bare leaf, exactly like the backend's own examples
    expect(serializeSimpleRule("AND", [leaf("AGE", { min: 40 })])).toEqual({
      fact: "AGE",
      value: { min: 40 },
    });
    // ≥2 leaves → grouped node with the chosen combinator
    expect(
      serializeSimpleRule("AND", [
        leaf("AGE", { min: 40 }),
        leaf("ROLE", { roles: ["patient"] }),
      ]),
    ).toEqual({
      op: "AND",
      children: [
        { fact: "AGE", value: { min: 40 } },
        { fact: "ROLE", value: { roles: ["patient"] } },
      ],
    });
    expect(
      serializeSimpleRule("OR", [
        leaf("CONDITION", { condition_id: "x" }),
        leaf("MEDICATION", { medication_id: "y" }),
      ]).op,
    ).toBe("OR");
    // non-JSON values degrade to {value:"…"} instead of crashing the admin
    expect(parseLeafValue("fa")).toEqual({ value: "fa" });
    expect(parseLeafValue('{"min":40}')).toEqual({ min: 40 });
  });

  it("creates a segment by pasting the exact DSL and letting the server validate", async () => {
    contentAdminApi.upsertAdminSegment.mockResolvedValue({ data: { id: "seg-9" } });
    renderWithAuth(<AdminSegmentsPage />, { user: anAdmin() });
    await screen.findByText("کاربران تازه");

    await userEvent.click(screen.getByRole("button", { name: "سگمنت جدید" }));
    const dialog = screen.getByRole("dialog");
    // focus is flaky right after the dialog opens: click each field before typing
    const slugField = within(dialog).getByLabelText(/slug/);
    await userEvent.click(slugField);
    await userEvent.type(slugField, "diabetics");
    const nameField = within(dialog).getByLabelText("نام");
    await userEvent.click(nameField);
    await userEvent.type(nameField, "دیابتی‌ها");
    // switch to the raw DSL surface and type the exact backend shape
    await userEvent.click(
      within(dialog).getByRole("button", { name: "واگذاری به JSON" }),
    );
    const ruleField = within(dialog).getByLabelText(/قاعدهٔ مخاطب/);
    // controlled textarea: set through the real onChange path (jsdom focus
    // churn after the mode toggle makes per-key typing here unreliable)
    fireEvent.change(ruleField, {
      target: {
        value: JSON.stringify({
          op: "AND",
          children: [
            { fact: "AGE", value: { min: 40 } },
            { fact: "ROLE", value: { roles: ["patient"] } },
          ],
        }),
      },
    });
    await waitFor(() => expect(ruleField.value).toContain('"op":"AND"'));
    await userEvent.click(within(dialog).getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(contentAdminApi.upsertAdminSegment).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: "diabetics",
          name: "دیابتی‌ها",
          rule: {
            op: "AND",
            children: [
              { fact: "AGE", value: { min: 40 } },
              { fact: "ROLE", value: { roles: ["patient"] } },
            ],
          },
        }),
      ),
    );
  });

  it("surfaces the server's delete refusal truthfully", async () => {
    contentAdminApi.deleteAdminSegment.mockResolvedValue({
      data: { deleted: false, reason: "still referenced" },
    });
    renderWithAuth(<AdminSegmentsPage />, { user: anAdmin() });
    await screen.findByText("کاربران تازه");

    await userEvent.click(screen.getAllByRole("button", { name: "حذف" })[0]);
    expect(
      await screen.findByText(/حذف انجام نشد: still referenced/),
    ).toBeInTheDocument();
    expect(screen.getByText("کاربران تازه")).toBeInTheDocument();
  });
});

describe("AdminJourneysPage (OPS-092)", () => {
  it("lists journeys and shows the steps in the detail drawer", async () => {
    renderWithAuth(<AdminJourneysPage />, { user: anAdmin() });
    expect(await screen.findByText("سفر فشار خون")).toBeInTheDocument();

    await userEvent.click(screen.getAllByText("سفر فشار خون")[0]);
    expect(await screen.findByText("شروع")).toBeInTheDocument();
    expect(screen.getByText("پیگیری")).toBeInTheDocument();
    // status chip appears in the list row AND the drawer
    expect(screen.getAllByText("پیش‌نویس").length).toBe(2);
  });

  it("adds a step with the exact CreateJourneyStepDto payload", async () => {
    contentAdminApi.addAdminJourneyStep.mockResolvedValue({ data: { id: "st-9" } });
    renderWithAuth(<AdminJourneysPage />, { user: anAdmin() });
    await screen.findByText("سفر فشار خون");

    await userEvent.click(screen.getByText("سفر فشار خون"));
    await userEvent.click(await screen.findByRole("button", { name: "افزودن گام" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("عنوان"), "اندازه‌گیری فشار");
    await userEvent.click(within(dialog).getByRole("button", { name: "افزودن" }));

    await waitFor(() =>
      expect(contentAdminApi.addAdminJourneyStep).toHaveBeenCalledWith(
        "j-1",
        expect.objectContaining({
          day_offset: 1,
          title: "اندازه‌گیری فشار",
          kind: "ARTICLE",
        }),
      ),
    );
  });

  it("publish is server-gated: a refusal is surfaced, list refetched", async () => {
    contentAdminApi.publishAdminJourney.mockRejectedValue(
      Object.assign(new Error("bad request"), {
        response: { data: { message: "JOURNEY_NEEDS_A_STEP" } },
      }),
    );
    renderWithAuth(<AdminJourneysPage />, { user: anAdmin() });
    await screen.findByText("سفر فشار خون");

    await userEvent.click(screen.getAllByText("سفر فشار خون")[0]);
    await userEvent.click(await screen.findByRole("button", { name: "انتشار" }));

    expect(await screen.findByText(/JOURNEY_NEEDS_A_STEP/)).toBeInTheDocument();
    // the refusal is authoritative: the journey is still DRAFT in the list
    expect(screen.getAllByText("پیش‌نویس").length).toBe(2);
  });
});

describe("AdminCampaignsPage (OPS-092)", () => {
  it("lists campaigns with server filters and opens the detail drawer", async () => {
    renderWithAuth(<AdminCampaignsPage />, { user: anAdmin() });
    expect(await screen.findByText("کمپین واکسن آنفلوانزا")).toBeInTheDocument();
    expect(contentAdminApi.listAdminCampaigns).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, perPage: 20 }),
    );

    await userEvent.click(screen.getAllByText("کمپین واکسن آنفلوانزا")[0]);
    expect(await screen.findByText(/مانع‌های فعال‌سازی: window_not_set/)).toBeInTheDocument();
    expect(screen.getByText(/۷ نفر/)).toBeInTheDocument();
  });

  it("creates a campaign with the exact CreateCampaignDto fields", async () => {
    contentAdminApi.createAdminCampaign.mockResolvedValue({ data: { id: "c-9" } });
    renderWithAuth(<AdminCampaignsPage />, { user: anAdmin() });
    await screen.findByText("کمپین واکسن آنفلوانزا");

    await userEvent.click(screen.getByRole("button", { name: "کمپین جدید" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/slug/), "walk-more");
    await userEvent.type(within(dialog).getByLabelText("نام"), "پیاده‌روی بیشتر");
    await userEvent.click(within(dialog).getByRole("button", { name: "ساخت" }));

    await waitFor(() =>
      expect(contentAdminApi.createAdminCampaign).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: "walk-more",
          name: "پیاده‌روی بیشتر",
          placement: "HOME_CARD",
        }),
      ),
    );
    // status is NEVER in the create payload — the server creates DRAFT only
    const payload = contentAdminApi.createAdminCampaign.mock.calls[0][0];
    expect(payload).not.toHaveProperty("status");
  });

  it("lifecycle buttons mirror the server transition map (READY→ACTIVE shown, COMPLETED none)", async () => {
    renderWithAuth(<AdminCampaignsPage />, { user: anAdmin() });
    await screen.findByText("کمپین واکسن آنفلوانزا");

    await userEvent.click(screen.getAllByText("کمپین واکسن آنفلوانزا")[0]);
    await screen.findByText("اقدامات وضعیت (تصمیم با سرور)");
    for (const label of ["پیش‌نویس", "زمان‌بندی‌شده", "فعال", "لغوشده"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    // COMPLETED is terminal: no such button exists
    expect(screen.queryByRole("button", { name: "پایان‌یافته" })).toBeNull();
  });

  it("posts the real status transition and echoes REAL analytics numbers", async () => {
    contentAdminApi.changeAdminCampaignStatus.mockResolvedValue({
      data: { id: "c-1", status: "ACTIVE" },
    });
    contentAdminApi.getAdminCampaignAnalytics.mockResolvedValue({
      data: {
        campaign_id: "c-1",
        status: "READY",
        window: { start_at: null, end_at: null, timezone: "UTC" },
        telemetry: {
          campaign_id: "c-1",
          impressions_total: 120,
          impressions_readers: 40,
          clicks: 9,
          dismissals: 3,
        },
        audience: { estimated_count: 7 },
      },
    });
    renderWithAuth(<AdminCampaignsPage />, { user: anAdmin() });
    await screen.findByText("کمپین واکسن آنفلوانزا");

    await userEvent.click(screen.getAllByText("کمپین واکسن آنفلوانزا")[0]);
    await screen.findByText("اقدامات وضعیت (تصمیم با سرور)");
    await userEvent.click(screen.getByRole("button", { name: "فعال" }));

    await waitFor(() =>
      expect(contentAdminApi.changeAdminCampaignStatus).toHaveBeenCalledWith("c-1", {
        status: "ACTIVE",
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: "دریافت تحلیل" }));
    // REAL telemetry numbers, echoed verbatim (fa-IR rendering)
    expect(await screen.findByText("۱۲۰")).toBeInTheDocument();
    expect(screen.getByText("۹")).toBeInTheDocument();
  });
});

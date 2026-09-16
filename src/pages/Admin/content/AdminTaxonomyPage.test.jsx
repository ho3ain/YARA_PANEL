import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminTaxonomyPage from "./AdminTaxonomyPage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../../testUtils/renderWithAuth";
import * as contentAdminApi from "../../../api/contentAdminApi";

jest.mock("../../../api/contentAdminApi");

const anAdmin = () =>
  aPharmacistUser({ role: "admin", permissions: ["admin.overview.read"] });

const TOPICS = [
  {
    id: "t-1",
    slug: "cardio",
    name: "قلب و عروق",
    description: null,
    parent_id: null,
    parent: null,
    is_system: true,
    enabled: true,
  },
  {
    id: "t-2",
    slug: "nutrition",
    name: "تغذیه",
    description: "تغذیهٔ درمانی",
    parent_id: "t-1",
    parent: { id: "t-1", name: "قلب و عروق" },
    is_system: false,
    enabled: false,
  },
];

const LIMITS = {
  max_rule_depth: 6,
  max_group_size: 12,
  max_predicates: 24,
  facts_supported: ["ROLE", "AGE"],
  facts_not_supported: [],
};

beforeEach(() => {
  contentAdminApi.listAdminTopics.mockResolvedValue({ data: TOPICS });
  contentAdminApi.listAdminTags.mockResolvedValue({
    data: [{ id: "g-1", slug: "bp", name: "فشار خون" }],
  });
  contentAdminApi.listAdminHealthGoals.mockResolvedValue({
    data: [{ id: "h-1", code: "BP_CONTROL", name: "کنترل فشار خون" }],
  });
  contentAdminApi.listAdminTreatmentStages.mockResolvedValue({
    data: [{ id: "s-1", code: "INITIAL", name: "شروع درمان", sequence: 1 }],
  });
  contentAdminApi.getAdminTaxonomyLimits.mockResolvedValue({ data: LIMITS });
});

describe("AdminTaxonomyPage (OPS-091)", () => {
  it("lists topics with parent, system flag and enabled state", async () => {
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });

    // "قلب و عروق" appears as its own row AND as nutrition's parent cell
    expect((await screen.findAllByText("قلب و عروق")).length).toBe(2);
    const nutritionRow = screen.getByRole("row", { name: /تغذیه/ });
    expect(within(nutritionRow).getByText("قلب و عروق")).toBeInTheDocument();
    expect(within(nutritionRow).getByText("غیرفعال")).toBeInTheDocument();
    // the SYSTEM topic's delete is dead by server rule; the user topic's is live
    const systemRow = screen.getByRole("row", { name: /cardio/ });
    expect(within(systemRow).getByRole("button", { name: "حذف" })).toBeDisabled();
    expect(
      within(nutritionRow).getByRole("button", { name: "حذف" }),
    ).toBeEnabled();
  });

  it("creates a topic with the exact CreateTopicDto fields", async () => {
    contentAdminApi.createAdminTopic.mockResolvedValue({
      data: { id: "t-9", slug: "sleep", name: "خواب" },
    });
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    await screen.findAllByText("قلب و عروق");

    await userEvent.click(screen.getByRole("button", { name: "موضوع جدید" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText(/slug/),
      "sleep",
    );
    await userEvent.type(within(dialog).getByLabelText("نام"), "خواب");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "ساخت" }),
    );

    await waitFor(() =>
      expect(contentAdminApi.createAdminTopic).toHaveBeenCalledWith({
        slug: "sleep",
        name: "خواب",
      }),
    );
    expect(await screen.findByText("موضوع ساخته شد.")).toBeInTheDocument();
  });

  it("updates a topic (slug stays read-only) and enables it", async () => {
    contentAdminApi.updateAdminTopic.mockResolvedValue({ data: { id: "t-2" } });
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    await screen.findByText("تغذیه");

    const row = screen.getByRole("row", { name: /تغذیه/ });
    await userEvent.click(within(row).getByRole("button", { name: "ویرایش" }));

    const dialog = screen.getByRole("dialog");
    const slugField = within(dialog).getByDisplayValue("nutrition");
    expect(slugField).toBeDisabled();

    await userEvent.click(within(dialog).getByRole("checkbox", { name: "فعال" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(contentAdminApi.updateAdminTopic).toHaveBeenCalledWith(
        "t-2",
        {
          name: "تغذیه",
          description: "تغذیهٔ درمانی",
          parent_id: "t-1",
          enabled: true,
        },
      ),
    );
  });

  it("surfaces the server's truthful delete refusal", async () => {
    contentAdminApi.deleteAdminTopic.mockResolvedValue({
      data: {
        deleted: false,
        reason: "still referenced by articles — disable it, or move those articles first",
      },
    });
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    await screen.findByText("تغذیه");

    const row = screen.getByRole("row", { name: /تغذیه/ });
    await userEvent.click(within(row).getByRole("button", { name: "حذف" }));

    expect(
      await screen.findByText(/حذف انجام نشد: still referenced by articles/),
    ).toBeInTheDocument();
    // the refusal is authoritative: no client-side pretending
    expect(screen.getByText("تغذیه")).toBeInTheDocument();
  });

  it("creates a tag and a health goal with DTO-exact payloads", async () => {
    contentAdminApi.createAdminTag.mockResolvedValue({ data: { id: "g-9" } });
    contentAdminApi.createAdminHealthGoal.mockResolvedValue({ data: { id: "h-9" } });
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    await screen.findAllByText("قلب و عروق");

    await userEvent.click(screen.getByRole("tab", { name: "برچسب‌ها" }));
    await userEvent.click(screen.getByRole("button", { name: "برچسب جدید" }));
    let dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/slug/), "sleep");
    await userEvent.type(within(dialog).getByLabelText("نام"), "خواب");
    await userEvent.click(within(dialog).getByRole("button", { name: "ساخت" }));
    await waitFor(() =>
      expect(contentAdminApi.createAdminTag).toHaveBeenCalledWith({
        slug: "sleep",
        name: "خواب",
      }),
    );
    // wait out the dialog exit transition: while it is mounted the page
    // behind it is aria-hidden and the tabs are not accessible by role
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(screen.getByRole("tab", { name: "هدف‌های سلامت" }));
    await userEvent.click(screen.getByRole("button", { name: "هدف سلامت جدید" }));
    dialog = screen.getByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText(/کد/),
      "sleep_quality",
    );
    await userEvent.type(within(dialog).getByLabelText("نام"), "کیفیت خواب");
    await userEvent.click(within(dialog).getByRole("button", { name: "ساخت" }));
    await waitFor(() =>
      expect(contentAdminApi.createAdminHealthGoal).toHaveBeenCalledWith({
        code: "SLEEP_QUALITY",
        name: "کیفیت خواب",
      }),
    );
  });

  it("shows taxonomy limits verbatim (display-only)", async () => {
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    // the numbers render exactly as the backend sends them (no re-formatting)
    expect(await screen.findByText(/حداکثر عمق 6/)).toBeInTheDocument();
    expect(screen.getByText(/حداکثر گزاره‌ها 24/)).toBeInTheDocument();
  });

  it("renders an empty state per tab", async () => {
    contentAdminApi.listAdminTags.mockResolvedValue({ data: [] });
    renderWithAuth(<AdminTaxonomyPage />, { user: anAdmin() });
    await screen.findAllByText("قلب و عروق");

    await userEvent.click(screen.getByRole("tab", { name: "برچسب‌ها" }));
    expect(await screen.findByText("برچسب‌ها ثبت نشده است.")).toBeInTheDocument();
  });
});

import { Routes, Route } from "react-router-dom";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminArticlesPage from "./AdminArticlesPage";
import AdminArticleDetailPage from "./AdminArticleDetailPage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../../testUtils/renderWithAuth";
import * as contentAdminApi from "../../../api/contentAdminApi";

jest.mock("../../../api/contentAdminApi");

const anAdmin = () =>
  aPharmacistUser({ role: "admin", permissions: ["admin.overview.read"] });

const LIST = {
  items: [
    {
      id: "a-1",
      title: "راهنمای فشار خون",
      status: "PUBLISHED",
      language: "fa",
    },
    { id: "a-2", title: "تغذیهٔ دیابتی‌ها", status: "DRAFT", language: "fa" },
  ],
  page: 1,
  limit: 20,
  total: 2,
};

const TOPICS = [
  { id: "t-1", name: "قلب و عروق", slug: "cardio" },
  { id: "t-2", name: "تغذیه", slug: "nutrition" },
];
const TAGS = [{ id: "g-1", name: "فشار خون" }];

const ARTICLE = {
  article: {
    id: "a-1",
    title: "راهنمای فشار خون",
    summary: "خلاصهٔ مقاله",
    body_markdown: "<p>متن <script>alert(1)</script>مقاله</p>",
    cover_url: "",
    language: "fa",
    status: "DRAFT",
    author_user_id: "00000000-0000-4000-8000-000000000001",
    topics: [{ id: "t-1", name: "قلب و عروق" }],
    tags: [{ id: "g-1", name: "فشار خون" }],
  },
};

describe("AdminArticlesPage (OPS-090)", () => {
  beforeEach(() => {
    contentAdminApi.listAdminArticles.mockResolvedValue({ data: LIST });
    contentAdminApi.listAdminTopics.mockResolvedValue({ data: TOPICS });
    contentAdminApi.listAdminTags.mockResolvedValue({ data: TAGS });
  });

  it("lists server-paged articles with status chips", async () => {
    renderWithAuth(<AdminArticlesPage />, { user: anAdmin() });

    expect(await screen.findByText("راهنمای فشار خون")).toBeInTheDocument();
    expect(screen.getByText("تغذیهٔ دیابتی‌ها")).toBeInTheDocument();
    expect(screen.getByText("منتشرشده")).toBeInTheDocument();
    expect(contentAdminApi.listAdminArticles).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 20 }),
    );
  });

  it("sends ONLY contracted filters to the server", async () => {
    renderWithAuth(<AdminArticlesPage />, { user: anAdmin() });
    await screen.findByText("راهنمای فشار خون");

    await userEvent.click(screen.getByLabelText("وضعیت"));
    await userEvent.click(
      within(screen.getByRole("listbox")).getByText("پیش‌نویس"),
    );

    await waitFor(() =>
      expect(contentAdminApi.listAdminArticles).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "DRAFT", page: 1 }),
      ),
    );
  });

  it("renders the server's 403 as a denied state (never a fake empty list)", async () => {
    const denied = Object.assign(new Error("forbidden"), { status: 403 });
    contentAdminApi.listAdminArticles.mockRejectedValueOnce(denied);
    renderWithAuth(<AdminArticlesPage />, { user: anAdmin() });

    expect(
      await screen.findByText("دسترسی به مدیریت محتوا ندارید"),
    ).toBeInTheDocument();
    expect(screen.queryByText("راهنمای فشار خون")).not.toBeInTheDocument();
  });

  it("shows an empty state (not a table) when the server returns no items", async () => {
    contentAdminApi.listAdminArticles.mockResolvedValue({
      data: { items: [], page: 1, limit: 20, total: 0 },
    });
    renderWithAuth(<AdminArticlesPage />, { user: anAdmin() });
    expect(
      await screen.findByText("مقاله‌ای با این فیلترها یافت نشد"),
    ).toBeInTheDocument();
  });
});

describe("AdminArticleDetailPage (OPS-090)", () => {
  beforeEach(() => {
    contentAdminApi.listAdminTopics.mockResolvedValue({ data: TOPICS });
    contentAdminApi.listAdminTags.mockResolvedValue({ data: TAGS });
    contentAdminApi.getAdminArticle.mockResolvedValue({ data: ARTICLE });
    contentAdminApi.listAdminArticles.mockResolvedValue({ data: LIST });
  });

  it("renders the editor prefilled with the assembled article (DTO-exact fields)", async () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/content/articles/:id"
          element={<AdminArticleDetailPage />}
        />
      </Routes>,
      { user: anAdmin(), route: "/admin/content/articles/a-1" },
    );

    expect(
      await screen.findByDisplayValue("راهنمای فشار خون"),
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("00000000-0000-4000-8000-000000000001"),
    ).toBeInTheDocument();
    // no invented fields: NO medical-review input exists in the DTO
    expect(screen.queryByLabelText(/بازبینی پزشکی/i)).not.toBeInTheDocument();
  });

  it("sanitize-preview strips script tags from the body (DOMPurify)", async () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/content/articles/:id"
          element={<AdminArticleDetailPage />}
        />
      </Routes>,
      { user: anAdmin(), route: "/admin/content/articles/a-1" },
    );
    await screen.findByDisplayValue("راهنمای فشار خون");

    await userEvent.click(screen.getByRole("tab", { name: "پیش‌نمایش" }));
    const preview = await screen.findByTestId("article-preview");
    expect(preview.textContent).toContain("متن");
    // the sanitized preview must not contain an executable script element
    expect(
      within(preview).queryByRole("script"),
    ).not.toBeInTheDocument();
    expect(preview.textContent).not.toContain("alert");
  });

  it("lifecycle: publishes through the server action and refetches (never optimistic)", async () => {
    contentAdminApi.changeAdminArticleStatus.mockResolvedValue({
      data: { id: "a-1", status: "PUBLISHED" },
    });
    // APPROVED is the only state whose server transitions include PUBLISHED
    contentAdminApi.getAdminArticle.mockResolvedValue({
      data: { ...ARTICLE, article: { ...ARTICLE.article, status: "APPROVED" } },
    });
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/content/articles/:id"
          element={<AdminArticleDetailPage />}
        />
      </Routes>,
      { user: anAdmin(), route: "/admin/content/articles/a-1" },
    );
    await screen.findByDisplayValue("راهنمای فشار خون");

    await userEvent.click(screen.getByRole("tab", { name: "چرخهٔ انتشار" }));
    await userEvent.click(screen.getByRole("button", { name: "منتشرشده" }));

    // the DTO requires the safety review for publishing
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("checkbox", {
        name: /بازبینی ایمنی محتوا/,
      }),
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "تایید" }),
    );

    await waitFor(() =>
      expect(contentAdminApi.changeAdminArticleStatus).toHaveBeenCalledWith(
        "a-1",
        { to: "PUBLISHED", safety_review: true },
      ),
    );
    // authoritative refetch after mutation
    await waitFor(() =>
      expect(contentAdminApi.getAdminArticle).toHaveBeenCalledTimes(2),
    );
  });

  it("creates via POST with the exact CreateArticleDto fields", async () => {
    contentAdminApi.createAdminArticle.mockResolvedValue({
      data: { id: "a-new" },
    });
    renderWithAuth(<AdminArticleDetailPage />, {
      user: anAdmin(),
      route: "/admin/content/new",
    });

    await screen.findByText("مقالهٔ جدید");
    await userEvent.type(
      screen.getByLabelText("عنوان"),
      "مقالهٔ آزمایشی فشار خون",
    );
    await userEvent.type(screen.getByLabelText("خلاصه"), "خلاصهٔ آزمایشی");
    await userEvent.type(
      screen.getByLabelText(/شناسهٔ نویسنده/),
      "00000000-0000-4000-8000-000000000001",
    );
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));

    await waitFor(() =>
      expect(contentAdminApi.createAdminArticle).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "مقالهٔ آزمایشی فشار خون",
          summary: "خلاصهٔ آزمایشی",
          language: "fa",
          author_user_id: "00000000-0000-4000-8000-000000000001",
          topic_ids: [],
          tag_ids: [],
        }),
      ),
    );
  });

  it("shows the read-only audit trail (existing audit rows, newest first)", async () => {
    contentAdminApi.getAdminArticleAudit.mockResolvedValue({
      data: [
        {
          id: "row-1",
          action: "status:ready_for_review",
          performed_by: "00000000-0000-4000-8000-00000000000a",
          created_at: "2026-09-14T08:00:00Z",
        },
        { id: "row-2", action: "create", performed_by: "x", created_at: "2026-09-14T07:00:00Z" },
      ],
    });
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/content/articles/:id"
          element={<AdminArticleDetailPage />}
        />
      </Routes>,
      { user: anAdmin(), route: "/admin/content/articles/a-1" },
    );
    await screen.findByDisplayValue("راهنمای فشار خون");

    await userEvent.click(screen.getByRole("tab", { name: "حسابرسی" }));
    await userEvent.click(screen.getByRole("button", { name: /نمایش تاریخچه/ }));

    expect(await screen.findByText("ایجاد")).toBeInTheDocument();
    expect(
      screen.getByText(/ready_for_review|در انتظار بازبینی/),
    ).toBeInTheDocument();
    expect(contentAdminApi.getAdminArticleAudit).toHaveBeenCalledWith("a-1");
  });

  it("edit is locked for live articles (server rule surfaced in UI)", async () => {
    contentAdminApi.getAdminArticle.mockResolvedValue({
      data: { ...ARTICLE, article: { ...ARTICLE.article, status: "PUBLISHED" } },
    });
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/content/articles/:id"
          element={<AdminArticleDetailPage />}
        />
      </Routes>,
      { user: anAdmin(), route: "/admin/content/articles/a-1" },
    );

    expect(
      await screen.findByText(/محتوای آن برای ویرایش\s*قفل است/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("عنوان")).toBeDisabled();
  });
});

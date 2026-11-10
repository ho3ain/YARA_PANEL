import api from "./client";
import {
  getMyPublicProfessional,
  saveMyPublicProfessional,
  uploadProfessionalImage,
  removeProfessionalImage,
} from "./professionalPublicApi";
jest.mock("./client", () => ({
  __esModule: true,
  default: { request: jest.fn() },
}));
beforeEach(() => {
  jest.clearAllMocks();
  api.request.mockResolvedValue({ data: { revision: 3 } });
});
it("uses registered authenticated /me, never an owner id from a form", async () => {
  expect(await getMyPublicProfessional()).toEqual({ revision: 3 });
  expect(api.request).toHaveBeenCalledWith(
    expect.objectContaining({ method: "GET", url: "/professionals/me" }),
  );
  await saveMyPublicProfessional({ revision: 2, headline: "title" });
  expect(api.request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: "PATCH",
      url: "/professionals/me",
      data: { revision: 2, headline: "title" },
    }),
  );
});
it("sends multipart bytes with revision and leaves boundary selection to the browser", async () => {
  const file = new File(["image"], "test.jpg", { type: "image/jpeg" });
  await uploadProfessionalImage("avatar", file, 2);
  const config = api.request.mock.calls[0][0];
  expect(config.url).toBe("/professionals/me/media/avatar");
  expect(config.data).toBeInstanceOf(FormData);
  expect(config.data.get("file")).toBe(file);
  expect(config.headers["If-Match"]).toBe("2");
  expect(config.headers["Content-Type"]).toBeUndefined();
});
it("deletes bytes server-side with the current revision", async () => {
  await removeProfessionalImage("banner", 3);
  expect(api.request).toHaveBeenCalledWith(
    expect.objectContaining({
      method: "DELETE",
      url: "/professionals/me/media/banner",
      headers: { "If-Match": "3" },
    }),
  );
});

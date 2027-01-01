import { getMe, login, refreshToken } from "../authApi";
import { request } from "../http";
import { ENDPOINTS } from "../endpoints";

jest.mock("../http", () => ({ request: jest.fn() }));

describe("Panel auth API audience", () => {
  beforeEach(() => jest.clearAllMocks());

  it("uses the Panel login, identity and refresh contracts—not the mobile routes", () => {
    const credentials = { email: "doctor@example.com", password: "Password1!" };
    login(credentials);
    getMe();
    refreshToken("refresh-1");

    expect(request).toHaveBeenNthCalledWith(1, ENDPOINTS.auth.panelLogin, {
      data: credentials,
    });
    expect(request).toHaveBeenNthCalledWith(2, ENDPOINTS.auth.panelMe);
    expect(request).toHaveBeenNthCalledWith(3, ENDPOINTS.auth.panelRefresh, {
      data: { refresh_token: "refresh-1" },
    });
    expect(ENDPOINTS.auth.panelLogin.path).not.toBe(ENDPOINTS.auth.login.path);
    expect(ENDPOINTS.auth.panelRefresh.path).not.toBe(ENDPOINTS.auth.refresh.path);
    expect(ENDPOINTS.auth.panelMe.path).not.toBe(ENDPOINTS.auth.me.path);
  });
});

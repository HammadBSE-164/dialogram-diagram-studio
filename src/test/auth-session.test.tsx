import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/components/AuthContext";
import { getMe, logout as logoutApi } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
}));

function Probe() {
  const { status, checkSession, logout } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <button type="button" onClick={() => void checkSession()}>
        check
      </button>
      <button type="button" onClick={() => void logout()}>
        logout
      </button>
    </div>
  );
}

describe("Lazy session check", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("makes no API calls on mount (public home page)", () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(getMe).not.toHaveBeenCalled();
    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
  });

  it("checks authorization on demand and reports unauthorized visitors", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(new Error("Unauthorized"));
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      screen.getByRole("button", { name: "check" }).click();
    });
    expect(getMe).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
  });

  it("marks the session authenticated when the on-demand check succeeds", async () => {
    vi.mocked(getMe).mockResolvedValueOnce({
      user: { id: "u1", email: "student@example.com", display_name: "Student" },
    });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      screen.getByRole("button", { name: "check" }).click();
    });
    expect(getMe).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
  });

  it("clears local auth state after logout succeeds", async () => {
    vi.mocked(getMe).mockResolvedValueOnce({
      user: { id: "u1", email: "student@example.com", display_name: "Student" },
    });
    vi.mocked(logoutApi).mockResolvedValueOnce({ ok: true });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      screen.getByRole("button", { name: "check" }).click();
    });
    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");

    await act(async () => {
      screen.getByRole("button", { name: "logout" }).click();
    });
    expect(logoutApi).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
  });
});

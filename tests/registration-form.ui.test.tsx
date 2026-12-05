// @vitest-environment jsdom
import React from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EventRegistrationPage } from "@/components/EventRegistrationPage";

vi.mock("next/image", () => ({
  default: ({
    priority: _priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    void _priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt ?? ""} />;
  },
}));

describe("EventRegistrationPage UI behavior", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders all required fields and keeps both optional consent checkboxes unchecked by default", () => {
    render(<EventRegistrationPage />);

    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();

    const newsletterBox = screen.getByLabelText(
      /receive newsletters, marketing communications/i
    ) as HTMLInputElement;
    const photoBox = screen.getByLabelText(
      /consent to being photographed or recorded/i
    ) as HTMLInputElement;

    expect(newsletterBox.checked).toBe(false);
    expect(photoBox.checked).toBe(false);
  });

  it("shows accessible client-side validation errors without calling fetch on invalid submission", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const user = userEvent.setup();
    render(<EventRegistrationPage />);

    await user.click(
      screen.getByRole("button", { name: /Complete Registration/i })
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Please enter your full name/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Please enter your phone number/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Please enter your email address/i)
    ).toBeInTheDocument();
  });

  it("handles network failure gracefully and preserves user input", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new TypeError("Failed to fetch")
    );
    const user = userEvent.setup();
    render(<EventRegistrationPage />);

    await user.type(screen.getByLabelText(/Full Name/i), "Wanjiku Kamau");
    await user.type(screen.getByLabelText(/Phone Number/i), "0712345678");
    await user.type(
      screen.getByLabelText(/Email Address/i),
      "wanjiku@example.com"
    );

    await user.click(
      screen.getByRole("button", { name: /Complete Registration/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Unable to reach the registration server/i)
      ).toBeInTheDocument();
    });

    // Entered values must remain intact so the attendee can retry
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue("Wanjiku Kamau");
    expect(screen.getByLabelText(/Phone Number/i)).toHaveValue("0712345678");
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue(
      "wanjiku@example.com"
    );
  });

  it("prevents multiple submissions while in flight and transitions to success confirmation screen", async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );

    const user = userEvent.setup();
    render(<EventRegistrationPage />);

    await user.type(screen.getByLabelText(/Full Name/i), "David Otieno");
    await user.type(screen.getByLabelText(/Phone Number/i), "0722 111 222");
    await user.type(
      screen.getByLabelText(/Email Address/i),
      "David.Otieno@Example.com"
    );
    await user.click(
      screen.getByLabelText(/consent to being photographed or recorded/i)
    );

    const submitButton = screen.getByRole("button", {
      name: /Complete Registration/i,
    });
    await user.click(submitButton);

    // Button is disabled while submitting
    expect(submitButton).toBeDisabled();
    await user.click(submitButton);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(
        JSON.stringify({
          message: "Registration successful.",
          registration: {
            fullName: "David Otieno",
            newsletterConsent: false,
            photoConsent: true,
            registeredAt: "2026-12-05T16:30:00.000Z",
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    await waitFor(() => {
      expect(
        screen.getByText(/You're successfully registered!/i)
      ).toBeInTheDocument();
    });

    // Form is hidden after success until user explicitly starts a new registration
    expect(screen.queryByLabelText(/Full Name/i)).not.toBeInTheDocument();
    expect(screen.getByText("David Otieno")).toBeInTheDocument();

    // Clicking "Register another attendee" reveals a fresh form
    await user.click(
      screen.getByRole("button", { name: /Register another attendee/i })
    );
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue("");
  });

  it("opens and closes the accessible Privacy Notice modal", async () => {
    const user = userEvent.setup();
    render(<EventRegistrationPage />);

    await user.click(
      screen.getAllByRole("button", { name: /Privacy Notice/i })[0]
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Kenya Data Protection Act, 2019/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Close Notice/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

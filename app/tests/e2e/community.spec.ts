import { test, expect } from "@playwright/test";
const id = "18000000-0000-4000-8000-000000000001",
  owner = "00000000-0000-4000-8000-000000000001";
const fixture = {
  profile: {
    display_name: "Learner",
    timezone: "Africa/Mogadishu",
    onboarding_step: 4,
    interests: [],
    learning_goal: null,
    daily_goal_minutes: 30,
  },
  courses: [],
  sessions: [],
  rests: [],
};
const community = {
  circles: [
    {
      id,
      owner_id: owner,
      name: "Our Data Learning Journey",
      topic: "Data Science",
      program_type: "certificate",
      program_name: "Data foundations",
      program_url: "https://www.coursera.org/learn/data",
      description: "Learn together.",
      visibility: "private",
    },
  ],
  members: [{ circle_id: id, user_id: owner }],
  posts: [],
  resources: [],
};
test.beforeEach(async ({ page }) => {
  await page.addInitScript((f) => {
    if (!localStorage.getItem("stride-preview-v1"))
      localStorage.setItem("stride-preview-v1", JSON.stringify(f));
  }, fixture);
});
test("discovery filters and searches example circles without inventing shared membership", async ({
  page,
}) => {
  await page.goto("/preview/dashboard");
  await page.getByRole("link", { name: "Community", exact: true }).click();
  await expect(page.locator(".community-circle-card")).toHaveCount(3);
  await page.getByRole("button", { name: "Data Science", exact: true }).click();
  await expect(page.locator(".community-circle-card")).toHaveCount(1);
  await expect(page.locator(".community-circle-card")).toContainText(
    "Somali Data Science Study Group",
  );
  await page
    .getByRole("combobox", { name: "Filter by field" })
    .selectOption("All fields");
  await page
    .getByRole("textbox", { name: "Search study groups or topics" })
    .fill("business");
  await expect(page.locator(".community-circle-card")).toHaveCount(1);
  await page.getByRole("link", { name: "View group" }).click();
  await expect(
    page.getByRole("button", { name: "Join group", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Question", exact: true }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Back to Community" }).click();
  await page.getByRole("tab", { name: "My groups" }).click();
  await expect(
    page.getByRole("heading", { name: "You haven’t joined a study group yet." }),
  ).toBeVisible();
});
test("create, skip invitations, manage details and post once persist across reload", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/preview/community/new");
  await page.getByLabel("Field", { exact: true }).selectOption("Data Science");
  await page
    .getByLabel("Group name", { exact: true })
    .fill("Our Data Learning Journey");
  await page
    .getByLabel("Course or certificate name", { exact: true })
    .fill("Data foundations");
  await page
    .getByLabel("Learning link (optional)", { exact: true })
    .fill("https://www.coursera.org/learn/data");
  await page
    .getByLabel("About your study group (optional)", { exact: true })
    .fill("Learn together.");
  await page
    .getByRole("button", { name: "Create study group" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Bring your friends along." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(
    page.getByText(
      "Invite links need a connected account service. This preview stays in this browser.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Share it your way" })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("works only on this computer");
  await expect(page.getByRole("button", { name: "Send invitations" })).toHaveCount(0);
  await page.getByRole("link", { name: "I’ll invite friends later" }).click();
  await expect(page.getByRole("tab", { name: "Members (1)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open program" })).toHaveAttribute("href", "https://www.coursera.org/learn/data");
  await page.getByRole("link", { name: "Group settings", exact: true }).click();
  await page.getByLabel("About", { exact: true }).fill("Practising data skills together.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("link", { name: "Back to study group", exact: true }).click();
  await expect(page.locator(".circle-workspace-header")).toContainText("Practising data skills together.");
  await page.getByRole("button", { name: "Question", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Sidee baynu data u baranaa?");
  await page.getByRole("textbox", { name: "Details", exact: true }).fill("Waxaan rabaa inaan practice sameyno.");
  await page.getByRole("button", { name: "Post question" }).click();
  await page.getByRole("link", { name: "Back to discussions" }).click();
  await expect(page.locator(".circle-workspace-posts")).toContainText(
    "Sidee baynu data u baranaa?",
  );
  await page.reload();
  await expect(page.locator(".circle-workspace-posts")).toContainText(
    "Sidee baynu data u baranaa?",
  );
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("stride-community-v1")!),
  );
  expect(
    stored.circles.filter((c: { example?: boolean }) => !c.example),
  ).toHaveLength(1);
  expect(stored.posts).toHaveLength(1);
  expect(stored.members).toHaveLength(1);
  expect(
    stored.circles.find((c: { example?: boolean }) => !c.example).visibility,
  ).toBe("private");
  expect(errors).toEqual([]);
});
test("community desktop pages keep readable controls and allow scrolling to their primary actions", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.addInitScript((c) => {
    if (!localStorage.getItem("stride-community-v1"))
      localStorage.setItem("stride-community-v1", JSON.stringify(c));
  }, community);
  for (const [width, height] of [
    [1536, 1024],
    [1440, 900],
    [1280, 720],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [route, action] of [
      ["/community", "Create a study group"],
      ["/community/new", "Create study group"],
      [`/community/${id}/invite`, "Go to study group"],
      [`/community/${id}`, "Invite friends"],
    ]) {
      await page.goto("/preview" + route);
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const primary = page.getByRole(
        route.endsWith("new") ? "button" : "link",
        {
          name: action,
          exact: true,
        },
      );
      await primary.scrollIntoViewIfNeeded();
      await expect(primary).toBeInViewport();
      if (route.endsWith("new")) {
        expect(
          await page
            .getByLabel("Course or certificate name", { exact: true })
            .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
        ).toBeGreaterThanOrEqual(16);
      }
      await expect
        .poll(() =>
          page.evaluate(() =>
            [...document.images]
              .filter((i) => {
                const box = i.getBoundingClientRect();
                return box.bottom > 0 && box.top < innerHeight;
              })
              .every((i) => i.complete && i.naturalWidth > 0),
          ),
        )
        .toBe(true);
    }
  }
});

test("long community lists and discussion feeds scroll as one document without compressing cards", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const circles = Array.from({ length: 30 }, (_, i) => ({
    ...community.circles[0],
    id: `18000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    name: `Learning circle ${i + 1}`,
    visibility: "public",
  }));
  const data = {
    ...community,
    circles,
    posts: Array.from({ length: 20 }, (_, i) => ({
      id: `19000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      circle_id: id,
      user_id: owner,
      body: `Discussion ${i + 1}: ${"How can we practise our new learning skills together? ".repeat(7)}`,
      kind: "discussion",
      parent_id: null,
      created_at: "2026-10-10T08:00:00.000Z",
    })),
  };
  await page.addInitScript(
    (d) => localStorage.setItem("stride-community-v1", JSON.stringify(d)),
    data,
  );
  await page.goto("/preview/community");
  await expect(page.locator(".community-circle-card")).toHaveCount(30);
  const list = page.locator(".community-circle-list");
  expect(await list.evaluate((el) => getComputedStyle(el).overflowY)).toBe(
    "visible",
  );
  await page
    .getByRole("heading", { name: "Learning circle 30", exact: true })
    .scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
  await page.goto(`/preview/community/${id}`);
  const posts = page.locator(".circle-workspace-posts article");
  await expect(posts).toHaveCount(20);
  expect(
    await page
      .locator(".circle-workspace-posts")
      .evaluate((el) => getComputedStyle(el).overflowY),
  ).toBe("visible");
  await posts.last().scrollIntoViewIfNeeded();
  await expect(posts.last()).toBeInViewport();
  expect(
    await page.evaluate(() => ({
      horizontal: document.documentElement.scrollWidth > innerWidth,
      vertical: document.documentElement.scrollHeight > innerHeight,
      scrolled: scrollY > 500,
    })),
  ).toEqual({ horizontal: false, vertical: true, scrolled: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  const tallerFont = await posts
    .first()
    .locator("p")
    .evaluate((el) => getComputedStyle(el).fontSize);
  await page.setViewportSize({ width: 1280, height: 600 });
  expect(
    await posts
      .first()
      .locator("p")
      .evaluate((el) => getComputedStyle(el).fontSize),
  ).toBe(tallerFont);
});
test("community forms reject unsafe links and unsigned account requests", async ({
  page,
  request,
}) => {
  await page.goto("/preview/community/new");
  await page.getByLabel("Field", { exact: true }).selectOption("Data Science");
  await page.getByLabel("Group name", { exact: true }).fill("Circle");
  await page.getByLabel("Course or certificate name", { exact: true }).fill("Learning");
  await page.getByLabel("Learning link (optional)").fill("javascript:alert(1)");
  await page
    .getByRole("button", { name: "Create study group" })
    .click();
  await expect(
    page.locator(".community-create-form .group-create-error"),
  ).toContainText("http or https");
  expect(
    await page.evaluate(() => localStorage.getItem("stride-community-v1")),
  ).toBeNull();
  const response = await request.get("/api/community");
  expect(response.status()).toBe(401);
  const invite = await request.get("/invite/19000000-0000-4000-8000-000000000001", { maxRedirects: 0 });
  expect(invite.status()).toBe(307);
  const destination = new URL(invite.headers().location, "http://127.0.0.1:3000");
  expect(destination.pathname).toBe("/log-in");
  expect(destination.searchParams.get("next")).toBe("/invite/19000000-0000-4000-8000-000000000001");
});

test("invite destination survives email login and switching to signup without accepting external redirects", async ({
  page,
}) => {
  const token = "19000000-0000-4000-8000-000000000001",
    next = `/invite/${token}`;
  await page.goto(`/log-in?next=${encodeURIComponent(next)}`);
  await expect(
    page.getByRole("link", { name: "Create an account", exact: true }),
  ).toHaveAttribute("href", `/sign-up?next=${encodeURIComponent(next)}`);
  await page.route("**/api/auth/log-in", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ next: "/dashboard" }),
    }),
  );
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("Password", { exact: true }).fill("preview-pass");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(`/log-in?next=${encodeURIComponent(next)}`);
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
  await page.goto("/log-in?next=https%3A%2F%2Fexample.com");
  await expect(
    page.getByRole("link", { name: "Create an account", exact: true }),
  ).toHaveAttribute("href", "/sign-up");
});

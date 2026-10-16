import { test, expect } from "@playwright/test";

const circle = "18000000-0000-4000-8000-000000000001";
const otherCircle = "18000000-0000-4000-8000-000000000002";
const post = "21000000-0000-4000-8000-000000000001";
const owner = "00000000-0000-4000-8000-000000000001";
const member = "00000000-0000-4000-8000-000000000002";
const root = `/preview/community/${circle}`;
const title = "How should we practise after each lesson?";
const learning = {
  profile: { display_name: "Learner", timezone: "Africa/Mogadishu", onboarding_step: 4, interests: [], learning_goal: null, daily_goal_minutes: 30 },
  courses: [], sessions: [], rests: [],
};
const community = {
  circles: [{ id: circle, owner_id: owner, name: "Our Data Learning Journey", topic: "Data Science", program_type: "certificate", program_name: "Data foundations", program_url: null, description: "", visibility: "private" }],
  members: [{ circle_id: circle, user_id: owner }],
  posts: [{ id: post, circle_id: circle, user_id: owner, title, body: "Waxaan rabaa inaan cashar kasta kadib samayno practice yar. Ma ku bilownaa exercises mise mini project?", kind: "question", created_at: "2026-10-10T10:00:00Z", parent_id: null }],
  resources: [], bookmarks: [],
};
test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ learning, community }) => {
    if (!localStorage.getItem("stride-preview-v1")) localStorage.setItem("stride-preview-v1", JSON.stringify(learning));
    if (!localStorage.getItem("stride-community-v1")) localStorage.setItem("stride-community-v1", JSON.stringify(community));
  }, { learning, community });
});

test("question and discussion compose with formatting, safe links and no study credit", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${root}/posts/new`);
  await expect(page.getByRole("button", { name: "Post question", exact: true })).toBeDisabled();
  await page.getByLabel("Title", { exact: true }).fill("Practice with a mini project");
  const details = page.getByRole("textbox", { name: "Details", exact: true });
  await details.fill("Try a project");
  await details.evaluate((el: HTMLTextAreaElement) => { el.focus(); el.setSelectionRange(6, 13); });
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(details).toHaveValue("Try a **project**");
  await page.getByRole("button", { name: "Insert link", exact: true }).click();
  await page.getByLabel("Link text", { exact: true }).fill("Course notes");
  await page.getByLabel("Link URL", { exact: true }).fill("javascript:alert(1)");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Insert link" })).toBeDisabled();
  await page.getByLabel("Link URL", { exact: true }).fill("https://example.org/notes");
  await page.getByRole("dialog").getByRole("button", { name: "Insert link" }).click();
  await page.getByRole("radio", { name: "Discussion", exact: true }).check();
  await expect(details).toHaveValue(/\*\*project\*\*/);
  await expect(details).toHaveAttribute("placeholder", "Share your idea and invite others to discuss...");
  await page.getByRole("button", { name: "Post discussion", exact: true }).click();
  await expect(page.locator("main h1")).toHaveText("Practice with a mini project");
  await expect(page.locator(".community-post-body strong")).toHaveText("project");
  await expect(page.getByRole("link", { name: "Course notes" })).toHaveAttribute("href", "https://example.org/notes");
  await expect(page.getByRole("link", { name: "Course notes" })).toHaveAttribute("rel", "noopener noreferrer");
  await page.reload();
  await expect(page.locator(".community-thread-kind")).toHaveText("Discussion");
  await page.getByRole("link", { name: "Back to discussions" }).click();
  await expect(page.locator(".circle-workspace-posts")).toContainText("Practice with a mini project");
  const saved = await page.evaluate(() => ({ learning: JSON.parse(localStorage.getItem("stride-preview-v1")!), community: JSON.parse(localStorage.getItem("stride-community-v1")!) }));
  expect(saved.community.posts).toHaveLength(2);
  expect(saved.learning.sessions).toHaveLength(0);
  expect(errors).toEqual([]);
});

test("bookmark, reply order, author edit and reload preserve one thread", async ({ page }) => {
  await page.goto(`${root}/posts/${post}`);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
  const reply = page.getByRole("textbox", { name: "Your reply", exact: true });
  await expect(page.getByRole("button", { name: "Post reply", exact: true })).toBeDisabled();
  await reply.fill("First, try exercises.");
  await page.getByRole("button", { name: "Post reply", exact: true }).click({ clickCount: 2 });
  await expect(page.locator(".community-reply-list article")).toHaveCount(1);
  await expect(reply).toHaveValue("");
  await expect(page.locator(".community-thread-post footer")).toContainText("1 reply");
  await page.waitForTimeout(20);
  await reply.fill("Then build a mini project.");
  await page.getByRole("button", { name: "Post reply", exact: true }).click();
  await expect(page.locator(".community-reply-list article")).toHaveCount(2);
  await expect(page.locator(".community-reply-list article").first()).toContainText("First, try exercises.");
  await page.getByRole("combobox", { name: "Reply order" }).selectOption("newest");
  await expect(page.locator(".community-reply-list article").first()).toContainText("Then build a mini project.");
  await page.reload();
  await expect(page.locator(".community-reply-list article")).toHaveCount(2);
  await page.getByRole("button", { name: "Post options" }).click();
  await page.getByRole("link", { name: "Edit post", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Practise with exercises first");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator("main h1")).toHaveText("Practise with exercises first");
  await expect(page.locator(".community-thread-post footer")).toContainText("2 replies");
  await page.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("stride-community-v1")!));
  expect(stored.posts).toHaveLength(3);
  expect(stored.bookmarks).toHaveLength(0);
});

test("cancel protects unsaved content, unsafe Markdown cannot inject HTML or image requests", async ({ page }) => {
  await page.goto(`${root}/posts/new`);
  await page.getByLabel("Title", { exact: true }).fill("Unsaved question");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Discard these changes?");
  await page.getByRole("button", { name: "Keep writing" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Unsaved question");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Discard changes", exact: true }).click();
  await expect(page).toHaveURL(root);
  await page.goto(`${root}/posts/new`);
  await page.getByLabel("Title", { exact: true }).fill("Safe content rendering");
  await page.getByRole("textbox", { name: "Details", exact: true }).fill('<script>window.injected=true</script>\n\n[unsafe](javascript:alert(1))\n\n![track](https://example.org/track.png)\n\n**Helpful**');
  await page.getByRole("button", { name: "Post question", exact: true }).click();
  await expect(page.locator(".community-post-body strong")).toHaveText("Helpful");
  await expect(page.locator(".community-post-body img, .community-post-body script, .community-post-body a")).toHaveCount(0);
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
});

test("wrong-community threads, nonmember composers and another author's edits are unavailable", async ({ page }) => {
  await page.goto(`${root}/posts/${post}`);
  await page.evaluate(({ otherCircle, member, post }) => {
    const c = JSON.parse(localStorage.getItem("stride-community-v1")!);
    c.circles.push({ ...c.circles[0], id: otherCircle, owner_id: member, name: "Another community", visibility: "public" });
    c.posts.find((p: { id: string }) => p.id === post).user_id = member;
    localStorage.setItem("stride-community-v1", JSON.stringify(c));
  }, { otherCircle, member, post });
  await page.goto(`${root}/posts/${post}`);
  await expect(page.getByRole("button", { name: "Post options" })).toHaveCount(0);
  await page.goto(`${root}/posts/${post}/edit`);
  await expect(page.locator("main h1")).toHaveText("Post unavailable.");
  await page.goto(`/preview/community/${otherCircle}/posts/${post}`);
  await expect(page.locator("main h1")).toHaveText("Post unavailable.");
  await page.goto(`/preview/community/${otherCircle}/posts/new`);
  await expect(page.locator("main h1")).toHaveText("Post unavailable.");
});

test("composer and replies stay readable across desktop sizes; long threads scroll naturally", async ({ page }) => {
  test.setTimeout(90000);
  for (const [width, height] of [[1536,1024],[1440,900],[1280,720],[1024,768]]) {
    await page.setViewportSize({ width, height });
    for (const route of [`${root}/posts/new`, `${root}/posts/${post}`]) {
      await page.goto(route);
      await page.locator("main h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const field = page.locator("main textarea");
      expect(await field.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
      const action = page.getByRole("button", { name: route.endsWith("new") ? "Post question" : "Post reply", exact: true });
      await action.scrollIntoViewIfNeeded();
      await expect(action).toBeInViewport();
      expect(await page.locator("main img").evaluateAll(imgs => imgs.every(i => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
    }
  }
  await page.evaluate(({ circle, post, owner }) => {
    const c = JSON.parse(localStorage.getItem("stride-community-v1")!);
    for (let i = 1; i <= 20; i++) c.posts.push({ id: `22000000-0000-4000-8000-${String(i).padStart(12, "0")}`, circle_id: circle, user_id: owner, parent_id: post, title: "", kind: "discussion", body: `Reply ${i}: ${"Useful detail. ".repeat(30)}`, created_at: new Date(Date.UTC(2026, 9, 10, 10, i)).toISOString() });
    localStorage.setItem("stride-community-v1", JSON.stringify(c));
  }, { circle, post, owner });
  await page.reload();
  await expect(page.locator(".community-reply-list article")).toHaveCount(20);
  await page.locator(".community-reply-list article").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".community-reply-list article").last()).toBeInViewport();
  expect(await page.evaluate(() => scrollY > 1000 && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Post reply", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Post reply", exact: true })).toBeInViewport();
});

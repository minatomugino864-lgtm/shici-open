import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("loads a compliant demo, records an answer and survives reload", async ({
  page
}) => {
  await page.goto("/");
  await expect(page.getByText("Open Starter · 理解一个词").first()).toBeVisible();
  const answers = page.locator(".answer-choice");
  await expect(answers).toHaveCount(4);
  const word = await page.locator(".study-word span").innerText();
  await answers.first().click();
  await expect(page.locator(".result-title")).toBeVisible();

  await page.getByRole("button", { name: "设置" }).click();
  await expect(page.getByText("当前有 1 个学习词和 0 条收藏/笔记")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Open Starter · 理解一个词").first()).toBeVisible();
  const nextWord = await page.locator(".study-word span").innerText();
  expect(nextWord).not.toBe(word);
  await page.getByRole("button", { name: "设置" }).click();
  await expect(page.getByText("当前有 1 个学习词和 0 条收藏/笔记")).toBeVisible();
});

test("imports a user word list and persists settings in IndexedDB", async ({
  page
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "设置" }).click();
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入词表" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: "my-travel-words.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "word,meaning,phonetic\nwander,漫步,/ˈwɒndə/\nwayfarer,旅人,/ˈweɪfeərə/\n"
    )
  });
  await expect(page.getByText("已导入词表“my-travel-words”，共 2 词")).toBeVisible();
  const wordlistSelect = page.getByLabel("当前词表");
  await expect(wordlistSelect).toHaveValue("my-travel-words");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "朗读 wander" })
  ).toBeVisible();
  await page.getByRole("button", { name: "设置" }).click();
  await expect(page.getByLabel("当前词表")).toHaveValue("my-travel-words");
});

test("edits review intervals and keeps a valid custom ladder", async ({
  page
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "设置" }).click();
  await page.getByLabel("第 1 档复习间隔天数").fill("45");
  await page.getByLabel("第 2 档复习间隔天数").fill("21");
  await page.getByRole("button", { name: "保存间隔" }).click();
  await expect(page.getByText("复习间隔已保存")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "设置" }).click();
  await expect(page.getByLabel("第 1 档复习间隔天数")).toHaveValue("45");
  await expect(page.getByLabel("第 2 档复习间隔天数")).toHaveValue("21");
});

test("exports a complete backup and restores it in a clean context", async ({
  browser,
  page
}) => {
  await page.goto("/");
  await page.locator(".answer-choice").first().click();
  await page.getByRole("button", { name: "设置" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出完整备份" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const backup = JSON.parse(await readFile(downloadPath!, "utf8"));
  expect(backup).toMatchObject({
    schemaVersion: 2,
    kind: "shici-open-backup"
  });
  expect(backup.collections).toHaveLength(1);
  expect(backup.collections[0].entries).toHaveLength(40);
  expect(backup.dictionaries).toHaveLength(1);
  expect(backup.dictionaries[0].entries).toHaveLength(40);
  expect(backup.studyProgress).toHaveLength(1);

  const cleanContext = await browser.newContext({
    viewport: { width: 390, height: 844 }
  });
  const cleanPage = await cleanContext.newPage();
  await cleanPage.goto("/");
  await cleanPage.getByRole("button", { name: "设置" }).click();
  const chooserPromise = cleanPage.waitForEvent("filechooser");
  await cleanPage.getByRole("button", { name: "导入并合并备份" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(downloadPath!);
  await expect(cleanPage.getByRole("heading", { name: "确认导入" })).toBeVisible();
  await cleanPage.getByRole("button", { name: "确认合并导入" }).click();
  await expect(cleanPage.getByText(/导入完成/)).toBeVisible();
  await expect(
    cleanPage.getByText("当前有 1 个学习词和 0 条收藏/笔记")
  ).toBeVisible();
  await cleanContext.close();
});

test("manifest, service worker and offline cold load are operational", async ({
  page,
  context
}) => {
  await page.goto("/");
  await expect(page.locator(".answer-choice")).toHaveCount(4);
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest).toMatchObject({
    name: "拾词 Shici · 开源词汇学习",
    display: "standalone",
    start_url: "/"
  });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".answer-choice")).toHaveCount(4);
  await context.setOffline(false);
});

test("mobile layout keeps navigation and study controls in reach", async ({
  page
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "主导航" });
  await expect(nav).toBeVisible();
  const box = await nav.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  await expect(page.locator(".study-word")).toBeInViewport();
  await page.getByRole("button", { name: "搜索" }).click();
  await page.getByRole("searchbox", { name: "搜索单词" }).fill("foster");
  await expect(page.getByText("找到 1 个结果")).toBeVisible();
});

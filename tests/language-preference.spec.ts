import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "en-US" });

async function dismissSeoSetup(page: Page) {
  await page.addLocatorHandler(
    page.getByRole("dialog", {
      name: /One quick setup step|开始前还需一步配置/,
    }),
    async (dialog) => {
      await dialog
        .getByRole("button", { name: /^(Dismiss|关闭)$/ })
        .first()
        .click();
    },
  );
}

test("switches the app language and remembers it after reloading", async ({
  page,
}) => {
  await dismissSeoSetup(page);
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

  await page
    .getByRole("region", { name: "Appearance" })
    .getByRole("combobox", { name: "Language" })
    .click();
  await page.getByRole("option", { name: "简体中文" }).click();
  await expect(page.getByRole("heading", { name: "设置" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");

  await page.reload();
  await expect(page.getByRole("heading", { name: "设置" })).toBeVisible();
  await page
    .getByRole("region", { name: "外观" })
    .getByRole("combobox", { name: "语言" })
    .click();
  await page.getByRole("option", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("English mode on a Chinese browser", () => {
  test.use({ locale: "zh-CN" });

  test("restores the original project settings layout and keeps English after a reload", async ({
    page,
  }) => {
    await dismissSeoSetup(page);

    await page.goto("/");
    await page.waitForURL(/\/p\/[^/]+\/?$/, { timeout: 30_000 });
    const projectPath = new URL(page.url()).pathname.replace(/\/$/, "");
    await page.goto(`${projectPath}/settings`);

    const chinesePanel = page.getByRole("region", {
      name: "常规",
      exact: true,
    });
    const chineseName = chinesePanel.getByRole("textbox", {
      name: "名称",
      exact: true,
    });
    await expect(chineseName).toBeVisible();
    const projectName = await chineseName.inputValue();
    await chineseName.fill("");
    await chinesePanel
      .getByRole("button", { name: "保存更改", exact: true })
      .click();
    await expect(chinesePanel.getByRole("alert")).toHaveText(
      "请输入项目名称。",
    );
    const interfaceLanguage = page.getByRole("combobox", {
      name: "界面语言",
      exact: true,
    });
    await interfaceLanguage.click();
    await page.getByRole("option", { name: "English", exact: true }).click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const englishPanel = page.getByRole("region", {
      name: "General",
      exact: true,
    });
    const englishName = englishPanel.getByRole("textbox", {
      name: "Name",
      exact: true,
    });
    await expect(englishName).toHaveValue("");
    await expect(englishPanel.getByRole("alert")).toHaveText(
      "Enter a project name.",
    );
    await expect(
      page.getByRole("region", { name: "Archive", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Preferences", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Keyword Research", exact: true }),
    ).toBeVisible();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const englishPicker = page.getByRole("combobox", {
      name: "Interface language",
      exact: true,
    });
    await expect(englishPicker).toBeVisible();
    await expect(englishName).toHaveValue(projectName);
    await englishPicker.click();
    await page.getByRole("option", { name: "简体中文", exact: true }).click();
    await expect(chinesePanel).toBeVisible();
  });
});

test("translates the project overview and restores its original English copy", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("openseo:locale", "zh-CN");
  });
  await dismissSeoSetup(page);
  await page.goto("/");
  await page.waitForURL(/\/p\/[^/]+\/?$/);

  const checklist = page.getByRole("region", { name: "入门清单" });
  await expect(
    checklist.getByRole("heading", { name: "开始使用" }),
  ).toBeVisible();
  await checklist.getByRole("button", { name: /研究竞争对手/ }).click();
  await expect(
    checklist.getByRole("button", { name: "查看竞争对手" }),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "自然搜索流量" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "是，连接 GA4" }),
  ).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem("openseo:locale", "en");
    window.dispatchEvent(
      new StorageEvent("storage", { key: "openseo:locale" }),
    );
  });
  await expect(
    page
      .getByRole("region", { name: "Onboarding checklist" })
      .getByRole("heading", { name: "Get started", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Organic traffic" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Yes, connect GA4" }),
  ).toBeVisible();
});

import { expect, test } from "@playwright/test";

test.use({ locale: "en-US" });

test("switches the app language and remembers it after reloading", async ({
  page,
}) => {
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

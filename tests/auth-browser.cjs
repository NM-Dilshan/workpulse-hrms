// Run after npm run build with ports 3000 and 5000 free. No Atlas access.
const { chromium } = require("@playwright/test");
const { randomBytes } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net");
const backend = createRequire(resolve("backend/package.json"));
const base = "http://localhost:3000";
const api = "http://localhost:5000";
let step = "startup";
function check(value) {
  if (!value) throw Error(step);
}
async function run() {
  for (const port of [3000, 5000]) {
    const probe = net.createServer().listen(port);
    await once(probe, "listening");
    probe.close();
  }
  Object.assign(process.env, {
    NODE_ENV: "test",
    CLIENT_URL: base,
    JWT_SECRET: randomBytes(48).toString("hex"),
    MONGODB_URI: "",
    MONGODB_TEST_URI: "",
    BCRYPT_ROUNDS: "10",
    COOKIE_SAME_SITE: "lax",
  });
  const { MongoMemoryServer } = backend("mongodb-memory-server-core");
  const mongoose = backend("mongoose");
  const { app } = backend("./dist/app");
  const { User } = backend("./dist/models/User");
  const { generateTemporaryPassword, hashPassword } = backend(
    "./dist/utils/password",
  );
  const { ensureIndexes, disconnectDatabase } = backend(
    "./dist/config/database",
  );
  const db = await MongoMemoryServer.create({ binary: { version: "7.0.14" } });
  let browser, server, web;
  try {
    await mongoose.connect(db.getUri(), {
      dbName: "workpulse_test",
      autoIndex: false,
    });
    await ensureIndexes();
    const secret = generateTemporaryPassword();
    const nextSecret = generateTemporaryPassword();
    const passwordHash = await hashPassword(secret);
    for (const [i, name] of ["admin", "employee", "first"].entries()) {
      await User.create({
        fullName: ["Avery Quinn", "Mira Silva", "Theo Lane"][i],
        email: name + "@example.org",
        role: i ? "EMPLOYEE" : "ADMIN",
        mustChangePassword: i === 2,
        employeeId: "TEST-" + i,
        phone: "0771234567",
        department: "Operations",
        designation: "Team Coordinator",
        passwordHash,
      });
    }
    server = app.listen(5000, "127.0.0.1");
    await once(server, "listening");
    web = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "-p", "3000"],
      {
        cwd: resolve("frontend"),
        env: { ...process.env, NODE_ENV: "production" },
        stdio: "ignore",
        windowsHide: true,
      },
    );
    for (let n = 0; n < 60; n++) {
      try {
        if ((await fetch(base)).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const page = await browser.newPage();
    page.setDefaultTimeout(12000);
    const issues = [];
    const calls = [];
    page.on("pageerror", () => issues.push("pageerror"));
    page.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/Failed to load resource.*(401|ERR_FAILED)/.test(m.text())
      )
        issues.push("console");
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && r.status() !== 401) issues.push(r.status());
    });
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.pathname.startsWith("/api/")) {
        calls.push(url.pathname);
        const method = url.pathname.endsWith("/me")
          ? "GET"
          : url.pathname.endsWith("change-password")
            ? "PATCH"
            : "POST";
        if (
          url.origin !== api ||
          r.method() !== method ||
          (method !== "GET" && r.headers()["x-workpulse-request"] !== "1")
        )
          issues.push("API contract");
      }
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const field = (name) => page.locator('input[name="' + name + '"]');
    const at = async (path) => {
      await page.waitForURL(base + path);
      await page.locator("h1").waitFor();
    };
    const go = async (path) => {
      await page.goto(base + path);
    };
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      await page.screenshot({
        path: "test-results/auth/" + name + ".png",
        fullPage: true,
      });
    };
    const sizes = [
      [1440, 900],
      [1280, 800],
      [1024, 768],
      [1920, 1080],
      [768, 1024],
      [360, 800],
      [390, 844],
    ];
    async function responsive(prefix) {
      for (const [width, height] of sizes) {
        step = prefix + " " + width;
        await page.setViewportSize({ width, height });
        await shot(prefix + "-" + width);
        check(
          await page.evaluate(() => {
            const fields = [
              ...document.querySelectorAll("input,button[type=submit]"),
            ].map((el) => el.getBoundingClientRect());
            return (
              document.documentElement.scrollWidth <= innerWidth &&
              fields.every(
                (r, i) =>
                  r.left >= 0 &&
                  r.right <= innerWidth &&
                  r.height >= 44 &&
                  (!i || r.top >= fields[i - 1].bottom),
              ) &&
              [...document.images].every((el) => el.naturalWidth > 0)
            );
          }),
        );
      }
      console.log(prefix, "seven widths passed");
    }
    async function login(name, key) {
      await field("email").fill(name + "@example.org");
      await field("email").press("Tab");
      check(
        await field("password").evaluate((el) => el === document.activeElement),
      );
      await page.keyboard.insertText(key);
      await page.keyboard.press("Enter");
    }
    step = "root login";
    await go("/");
    await at("/login");
    await responsive("login");
    step = "validation";
    await button("Sign in").click();
    await page.getByText("Enter your email address.").waitFor();
    await field("email").fill("invalid");
    await page.getByText("Enter a valid email address.").waitFor();
    await shot("validation");
    await button("Show password").click();
    check((await field("password").getAttribute("type")) === "text");
    await button("Hide password").click();
    await login("admin", nextSecret);
    await page.getByText("Incorrect email or password.").waitFor();
    step = "admin login and duplicate prevention";
    await field("password").fill("");
    await login("admin", secret);
    await page.keyboard.press("Enter");
    await at("/admin/dashboard");
    check(calls.filter((p) => p.endsWith("/login")).length === 2);
    check(
      (await page.context().cookies()).some(
        (c) => c.name === "workpulse_session" && c.httpOnly,
      ),
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    async function workspace(role) {
      await responsive(role);
      step = role + " drawer";
      await button("Open profile menu").click();
      const menu = page.getByRole("menu");
      await menu.waitFor();
      await shot(role + "-mobile-menu");
      const bounds = await menu.boundingBox();
      check(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 390);
      await menu.getByText("Sign out").click();
      await button("Cancel").click();
      await page.locator("#profile-trigger:focus").waitFor();
      await button("More").click();
      await page.getByRole("dialog").waitFor();
      await shot(role + "-drawer");
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await button("More").click();
      await page
        .getByRole("dialog")
        .getByText(/Requests/)
        .click();
      await at("/" + role + "/requests");
      await page
        .getByRole("navigation", { name: "Mobile navigation" })
        .getByText("Overview")
        .click();
      await at("/" + role + "/dashboard");
      await page.setViewportSize({ width: 1440, height: 900 });
      step = role + " sidebar";
      await button("Collapse sidebar").click();
      await button("Expand sidebar").waitFor();
      await shot(role + "-collapsed");
      await page.reload();
      await button("Expand sidebar").waitFor();
      await page.keyboard.press("Control+b");
      await button("Collapse sidebar").waitFor();
      const nav = page.getByRole("navigation", {
        name: "Workspace navigation",
      });
      check(
        !(await nav
          .locator(
            'a[href^="/' + (role === "admin" ? "employee" : "admin") + '/"]',
          )
          .count()),
      );
      for (const href of await nav
        .locator('a[href^="/' + role + '/"]')
        .evaluateAll((links) => links.map((link) => link.pathname))) {
        step = href;
        await nav.locator('a[href="' + href + '"]').click();
        await at(href);
        await nav
          .locator('a[href="' + href + '"][aria-current=page]')
          .waitFor();
        await page.locator("[aria-label=Breadcrumb] a").first().click();
        await at("/" + role + "/dashboard");
      }
      step = role + " profile";
      await button("Open profile menu").focus();
      await page.keyboard.press("Enter");
      await page.getByRole("menu").waitFor();
      await shot(role + "-menu");
      await page.getByRole("menuitem").first().click();
      await at(role === "admin" ? "/admin/account" : "/employee/profile");
      await shot(role + "-account");
      await button("Sign out").click();
      await button("Cancel").waitFor();
      await shot(role + "-logout");
      await button("Cancel").click();
      await page.getByRole("alertdialog").waitFor({ state: "hidden" });
      await nav.getByText("Overview").click();
      await at("/" + role + "/dashboard");
    }
    async function confirmLogout() {
      if (page.viewportSize().width < 1024) await button("More").click();
      await button("Sign out").click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Sign out" })
        .click();
    }
    await workspace("admin");
    await page.reload();
    await at("/admin/dashboard");
    await go("/login");
    await at("/admin/dashboard");
    step = "wrong role";
    await go("/employee/dashboard");
    await at("/unauthorized");
    await page.getByText("Back to my dashboard").click();
    await at("/admin/dashboard");
    await page.getByText("Change Password", { exact: true }).click();
    await at("/change-password");
    await field("currentPassword").waitFor();
    await field("currentPassword").fill(secret);
    await field("newPassword").fill(nextSecret);
    await field("confirmPassword").fill(nextSecret);
    await button("Save new password").click();
    await at("/admin/dashboard");
    step = "logout failure and retry";
    await page.route("**/auth/logout", (r) => r.abort());
    await confirmLogout();
    await button("Retry logout").waitFor();
    await page.unroute("**/auth/logout");
    await button("Retry logout").click();
    await at("/login");
    await page.goBack();
    await at("/login");
    await go("/admin/dashboard");
    await at("/login");
    step = "employee";
    await login("employee", secret);
    await at("/employee/dashboard");
    await workspace("employee");
    await go("/admin/dashboard");
    await at("/unauthorized");
    await button("Log out").click();
    await at("/login");
    step = "restricted";
    await login("first", secret);
    await at("/change-password");
    await go("/employee/dashboard");
    await at("/change-password");
    await responsive("change");
    step = "password change";
    await field("currentPassword").fill(secret);
    await field("newPassword").fill(nextSecret);
    await page.locator("#requirements li.text-success-ink").first().waitFor();
    check(
      (await page.locator("#requirements li.text-success-ink").count()) === 6,
    );
    await field("confirmPassword").fill(secret);
    await page.getByText("Passwords do not match.").waitFor();
    check(await button("Save new password").isDisabled());
    await field("confirmPassword").fill(nextSecret);
    await button("Save new password").click();
    await at("/employee/dashboard");
    await page.reload();
    await at("/employee/dashboard");
    await confirmLogout();
    await at("/login");
    step = "expired session";
    await page.setViewportSize({ width: 1280, height: 800 });
    await login("first", nextSecret);
    await at("/employee/dashboard");
    await page.context().clearCookies();
    await page.getByText("Change Password", { exact: true }).click();
    await at("/change-password");
    await field("currentPassword").fill(nextSecret);
    await field("newPassword").fill(secret);
    await field("confirmPassword").fill(secret);
    await button("Save new password").click();
    await at("/login");
    await page
      .getByText("Your session has expired. Please sign in again.")
      .waitFor();
    step = "server unavailable";
    await page.route("**/auth/me", (r) => r.abort());
    await page.reload();
    await button("Retry").waitFor();
    await page.unroute("**/auth/me");
    await button("Retry").click();
    await at("/login");
    step = "console and network";
    console.log("API calls", calls.length, "issues", issues);
    check(calls.length < 55 && !issues.length);
    console.log("Browser workflow passed");
  } finally {
    await browser?.close();
    web?.kill();
    server?.close();
    await disconnectDatabase();
    await db.stop();
  }
}
run().catch((error) => {
  console.error(
    "Failed at",
    step,
    error.name,
    error.code ?? "",
    error.stack?.match(/auth-browser.cjs:\d+/)?.[0],
  );
  process.exitCode = 1;
});

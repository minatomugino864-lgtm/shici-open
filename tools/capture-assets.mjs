import { spawn } from "node:child_process";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "@playwright/test";

const port = 4180;
const baseUrl = `http://127.0.0.1:${port}`;
const outputDir = path.resolve("docs/screenshots");
await mkdir(outputDir, { recursive: true });

const server = spawn(
  "npm",
  [
    "run",
    "preview",
    "--",
    "--host",
    "127.0.0.1",
    "--port",
    String(port)
  ],
  {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "0" }
  }
);

try {
  await waitForServer(baseUrl);
  const browser = await chromium.launch();
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(baseUrl);
  await mobilePage.locator(".answer-choice").first().waitFor();
  await mobilePage.waitForTimeout(3500);
  await mobilePage.screenshot({
    path: path.join(outputDir, "mobile-study.png"),
    fullPage: false
  });
  await mobilePage.locator(".answer-choice").first().click();
  await mobilePage.locator(".result-card").scrollIntoViewIfNeeded();
  await mobilePage.screenshot({
    path: path.join(outputDir, "mobile-review-slider.png"),
    fullPage: false
  });
  await mobilePage.locator(".dictionary-card").scrollIntoViewIfNeeded();
  await mobilePage.screenshot({
    path: path.join(outputDir, "mobile-dictionary.png"),
    fullPage: false
  });
  await mobilePage.getByRole("button", { name: "设置" }).click();
  await mobilePage.screenshot({
    path: path.join(outputDir, "mobile-settings.png"),
    fullPage: false
  });
  await mobile.close();

  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1
  });
  const desktopPage = await desktop.newPage();
  await desktopPage.goto(baseUrl);
  await desktopPage.locator(".answer-choice").first().waitFor();
  await desktopPage.waitForTimeout(3500);
  await desktopPage.screenshot({
    path: path.join(outputDir, "desktop-study.png"),
    fullPage: false
  });
  await desktopPage.getByRole("button", { name: "设置" }).click();
  await desktopPage.screenshot({
    path: path.join(outputDir, "desktop-settings.png"),
    fullPage: false
  });
  await desktop.close();

  const [studyShot, icon, chineseFont, englishFont] = await Promise.all([
    readFile(path.join(outputDir, "mobile-study.png")),
    readFile("public/icon-1024.png"),
    readFile("src/assets/fonts/ZCOOLKuaiLe-Regular.ttf"),
    readFile("src/assets/fonts/Mali-SemiBold.ttf")
  ]);
  const hero = await browser.newPage({
    viewport: { width: 1280, height: 640 },
    deviceScaleFactor: 2
  });
  await hero.setContent(`
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
@font-face{font-family:ZCOOL;src:url(data:font/ttf;base64,${chineseFont.toString("base64")}) format("truetype")}
@font-face{font-family:Mali;src:url(data:font/ttf;base64,${englishFont.toString("base64")}) format("truetype")}
*{box-sizing:border-box}html,body{margin:0;width:1280px;height:640px;overflow:hidden}
body{font-family:ZCOOL,"PingFang SC",sans-serif;color:#0350d1;background:#fff7db}
.canvas{position:relative;width:100%;height:100%;overflow:hidden;background:
 radial-gradient(circle at 8% 2%,rgba(255,168,194,.38),transparent 31%),
 radial-gradient(circle at 95% 90%,rgba(255,194,20,.38),transparent 30%),#fff7db;
 padding:42px 54px;display:grid;grid-template-columns:1.08fr .92fr;gap:30px}
.canvas:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;background-image:
 radial-gradient(circle,rgba(3,80,209,.11) .7px,transparent 1px),
 radial-gradient(circle,rgba(255,194,20,.14) .6px,transparent .9px);
 background-position:0 0,17px 23px;background-size:27px 29px,31px 33px}
.copy{position:relative;z-index:2;display:flex;flex-direction:column;justify-content:center}
.brand{display:flex;align-items:center;gap:14px;margin-bottom:20px}
.icon{width:64px;height:64px;border:2px solid #0350d1;border-radius:18px;box-shadow:0 6px 0 rgba(3,80,209,.12);object-fit:cover}
.name{font-size:34px;line-height:1}.latin{font-family:Mali;font-size:13px;letter-spacing:.15em;margin-bottom:6px}
h1{font-size:46px;line-height:1.24;font-weight:400;margin:0 0 17px;max-width:560px}
.accent{color:#ff5f91}.mark{position:relative;white-space:nowrap}.mark:after{content:"";position:absolute;left:0;right:0;bottom:4px;height:9px;background:#ffc214;z-index:-1;border-radius:5px;transform:rotate(-1deg)}
.lead{font-family:"PingFang SC","Hiragino Sans GB",sans-serif;font-size:18px;line-height:1.65;color:rgba(3,80,209,.72);max-width:550px;margin:0 0 20px}
.tags{display:flex;gap:8px;flex-wrap:wrap}.tag{padding:6px 11px;border:1.5px solid rgba(3,80,209,.55);border-radius:999px;background:rgba(255,247,219,.72);font-size:12px}
.visual{position:relative;z-index:2;display:flex;align-items:center;justify-content:center}
.halo{position:absolute;width:430px;height:430px;border-radius:50%;background:rgba(255,168,194,.22);filter:blur(3px)}
.phone{position:relative;width:270px;padding:9px;border:3px solid #0350d1;border-radius:36px;background:#fff7db;box-shadow:0 20px 46px rgba(90,48,38,.23),10px 12px 0 rgba(3,80,209,.12);transform:rotate(3deg)}
.phone img{display:block;width:100%;border-radius:27px}
.spark{position:absolute;font-family:Mali;font-size:48px;color:#ffc214;transform:rotate(16deg)}
.spark.one{top:27px;right:68px}.spark.two{bottom:49px;left:16px;color:#ff8eb1;transform:rotate(-12deg)}
.footer{position:absolute;z-index:3;left:56px;bottom:19px;font-family:Mali;font-size:11px;letter-spacing:.08em;color:rgba(3,80,209,.52)}
</style>
</head>
<body>
<main class="canvas">
  <section class="copy">
    <div class="brand">
      <img class="icon" src="data:image/png;base64,${icon.toString("base64")}" alt="" />
      <div><div class="latin">SHICI / OPEN</div><div class="name">拾词</div></div>
    </div>
    <h1>不要只记住一个翻译，<br><span class="mark">试着真正理解</span>一个单词。</h1>
    <p class="lead">词典驱动 · 复习节奏自主可控 · 本地优先。<br>一个可以自己部署、自己带词库与词典的开源词汇学习工具。</p>
    <div class="tags"><span class="tag">Dictionary-first</span><span class="tag">Local-first</span><span class="tag">PWA</span><span class="tag">MIT</span></div>
  </section>
  <section class="visual">
    <div class="halo"></div>
    <div class="spark one">✦</div><div class="spark two">✧</div>
    <div class="phone"><img src="data:image/png;base64,${studyShot.toString("base64")}" alt="拾词学习界面" /></div>
  </section>
  <div class="footer">A DICTIONARY YOU CAN LIVE IN · SHICI / OPEN</div>
</main>
</body>
</html>`);
  await hero.screenshot({
    path: "public/social-preview.png",
    fullPage: false
  });
  await hero.screenshot({
    path: path.join(outputDir, "hero-banner.png"),
    fullPage: false
  });
  await hero.close();
  await browser.close();
  console.log(`Captured visual assets in ${outputDir}.`);
} finally {
  server.kill("SIGTERM");
}

async function waitForServer(url) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Wait until the preview server is listening.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Preview server did not start in time.");
}

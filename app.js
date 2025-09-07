// 简单的固定密码校验
const PASSWORD = "123456";
const AUTH_KEY = "wm_auth";
const API_AK = "217984109f2e4f2b9352738afe1be33d";

const $ = (sel) => document.querySelector(sel);
const toast = (msg) => {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 1800);
};

function saveAuth() {
  sessionStorage.setItem(AUTH_KEY, "1");
}
function authed() {
  return sessionStorage.getItem(AUTH_KEY) === "1";
}
function checkAuthOnLoad() {
  if (authed()) {
    $("#auth-screen").style.display = "none";
  }
}

$("#password-submit").addEventListener("click", () => {
  const val = $("#password-input").value.trim();
  if (val === PASSWORD) {
    saveAuth();
    $("#auth-screen").style.display = "none";
    toast("验证成功，欢迎使用");
  } else {
    $("#auth-error").textContent = "密码错误";
  }
});
$("#password-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("#password-submit").click();
});

window.addEventListener("DOMContentLoaded", checkAuthOnLoad);

// 正则从文本中提取http/https链接
const linkRegex = /(https?:\/\/[^\s\u4e00-\u9fa5"'<>]+)/gi;

function extractLink(text) {
  const m = text.match(linkRegex);
  return m && m.length ? m[0] : "";
}

$("#extract-btn").addEventListener("click", () => {
  const text = $("#share-input").value;
  const link = extractLink(text);
  if (link) {
    $("#extracted-link").textContent = `已提取链接：${link}`;
  } else {
    $("#extracted-link").textContent = "未识别到有效链接";
  }
});

$("#clear-btn").addEventListener("click", () => {
  $("#share-input").value = "";
  $("#extracted-link").textContent = "";
  $("#result").classList.add("hidden");
});

async function parseLink() {
  const raw = $("#share-input").value.trim();
  const link = extractLink(raw);
  if (!link) {
    toast("请先粘贴包含 http/https 的分享链接");
    return;
  }

  const btn = $("#parse-btn");
  btn.disabled = true;
  btn.textContent = "解析中...";

  try {
    const api = `https://api.guijianpan.com/waterRemoveDetail/xxmQsyByAk?ak=${API_AK}&link=${encodeURIComponent(link)}`;
    const res = await fetch(api, { method: "GET" });
    if (!res.ok) throw new Error("网络错误");
    const data = await res.json();

    if (!data || data.code !== "10000" || !data.content || !data.content.success) {
      throw new Error(data?.msg || "解析失败");
    }

    const c = data.content;
    const title = c.title || "";
    const videoUrl = (c.url || "").replace(/\s|`/g, "");
    const coverUrl = (c.cover || "").replace(/\s|`/g, "");

    $("#res-title").textContent = title;

    const vA = $("#res-video-url");
    vA.href = videoUrl; vA.textContent = videoUrl ? "打开" : "无";

    const cA = $("#res-cover-url");
    cA.href = coverUrl; cA.textContent = coverUrl ? "打开" : "无";

    const img = $("#res-cover");
    img.src = coverUrl;

    const note = $("#note");
    note.textContent = "如果无法下载，请右键另存为，或复制链接用浏览器/下载器打开。";

    $("#result").classList.remove("hidden");

    // 绑定复制与下载
    document.querySelectorAll("button.mini").forEach(btn => {
      btn.onclick = () => {
        if (btn.dataset.copy) {
          const val = btn.dataset.copy === 'video' ? videoUrl : coverUrl;
          if (val) {
            navigator.clipboard.writeText(val).then(() => toast("已复制链接"));
          }
          return;
        }
        if (btn.dataset.download) {
          const val = btn.dataset.download === 'video' ? videoUrl : coverUrl;
          if (val) downloadByA(val, btn.dataset.download);
        }
      }
    });

  } catch (e) {
    console.error(e);
    toast(e.message || "解析失败");
  } finally {
    btn.disabled = false;
    btn.textContent = "开始解析";
  }
}

function downloadByA(url, type) {
  const a = document.createElement('a');
  a.href = url;
  a.download = type === 'video' ? 'video.mp4' : 'cover.jpg';
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

$("#parse-btn").addEventListener("click", parseLink);
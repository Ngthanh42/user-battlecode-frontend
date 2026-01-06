// index.js - Trang nhiệm vụ
(() => {
  "use strict";

  let selectedProblemId = null;
  let currentFilter = "all";

  const $ = (id) => document.getElementById(id);

  const ESC = { "&": "&" + "amp;", "<": "&" + "lt;", ">": "&" + "gt;", '"': "&" + "quot;", "'": "&#" + "39;" };
  const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ESC[ch] || ch);

  function badgeDifficulty(d) {
    if (d === "easy") return "badge badge-easy";
    if (d === "medium") return "badge badge-medium";
    return "badge badge-hard";
  }

  function renderHeaderUser() {
    const u = Store.getActiveUser();
    $("userAvatar").textContent = u.avatar || "👤";
    $("userPoints").textContent = String(u.points || 0);
    $("userLevel").textContent = `Lvl ${Store.levelFromPoints(u.points || 0)}`;
  }

  function getProblemIdFromUrl() {
    const url = new URL(location.href);
    const pid = url.searchParams.get("problemId");
    const n = Number(pid);
    return Number.isFinite(n) ? n : null;
  }

  function setUrlProblemId(pid) {
    const url = new URL(location.href);
    url.searchParams.set("problemId", String(pid));
    history.replaceState({}, "", url.toString());
  }

  function renderProblemList() {
    const list = $("problemList");
    const probs = Store.getAllProblems()
        .filter((p) => currentFilter === "all" ? true : p.difficulty === currentFilter);

    if (probs.length === 0) {
      list.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><p>Không có bài nào.</p></div>`;
      return;
    }

    list.innerHTML = probs.map((p) => {
      const selected = p.id === selectedProblemId ? "selected" : "";
      const prefix = p.isUserCreated ? "👤 " : "";
      return `
        <div class="problem-item ${selected}" data-id="${p.id}">
          <div class="problem-title">${prefix}${escapeHtml(p.title)}</div>
          <div class="problem-meta">
            <span class="${badgeDifficulty(p.difficulty)}">${escapeHtml(p.difficulty)}</span>
            <span class="points">+${p.points} ⭐</span>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderProblemDetail() {
    const wrap = $("problemDetail");
    const p = Store.getProblemById(selectedProblemId);

    if (!p) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><p>Chọn một nhiệm vụ để xem chi tiết.</p></div>`;
      return;
    }

    const prefix = p.isUserCreated ? "👤 " : "";
    wrap.innerHTML = `
      <div>
        <div class="problem-title" style="font-size:22px; margin-bottom:10px;">
          ${prefix}${escapeHtml(p.title)}
        </div>
        <div class="problem-meta" style="margin-bottom:12px;">
          <span class="${badgeDifficulty(p.difficulty)}">${escapeHtml(p.difficulty)}</span>
          <span class="points">+${p.points} ⭐</span>
        </div>

        <div style="line-height:1.7; color: rgba(255,255,255,0.9);">
          <b>📝 Mô tả:</b><br/>
          ${escapeHtml(p.description)}
        </div>

        <div class="hr"></div>

        <div>
          <b>💡 Ví dụ:</b>
          ${(p.examples || []).map((ex, i) => `
            <div class="code-block" style="margin-top:10px;">
              <div style="font-weight:900; color:#00d4ff;">Ví dụ ${i + 1}</div>
              <div class="sub-meta" style="margin-top:8px;">
                <b>Input:</b> ${escapeHtml(ex.input)}<br/>
                <b>Output:</b> ${escapeHtml(ex.output)}<br/>
                ${ex.explanation ? `<b>Giải thích:</b> ${escapeHtml(ex.explanation)}` : ""}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function bindFilters() {
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter || "all";
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderProblemList();
      });
    });
  }

  function bindListClick() {
    $("problemList").addEventListener("click", (e) => {
      const item = e.target.closest(".problem-item");
      if (!item) return;
      selectedProblemId = Number(item.dataset.id);
      setUrlProblemId(selectedProblemId);
      renderProblemList();
      renderProblemDetail();
    });
  }

  function bindGoSubmissions() {
    $("btnGoSubmissions").addEventListener("click", () => {
      if (!selectedProblemId) {
        alert("Bạn chưa chọn bài!");
        return;
      }
      const url = new URL("submissions.html", location.href);
      url.searchParams.set("problemId", String(selectedProblemId));
      location.href = url.toString();
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    Store.init();
    renderHeaderUser();

    selectedProblemId = getProblemIdFromUrl() || Store.getAllProblems()[0]?.id || null;
    if (selectedProblemId) setUrlProblemId(selectedProblemId);

    bindFilters();
    bindListClick();
    bindGoSubmissions();

    renderProblemList();
    renderProblemDetail();
  });
})();

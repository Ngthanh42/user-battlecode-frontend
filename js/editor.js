// editor.js
(function () {
  const UI = {
    problemId: null,
    problem: null,

    init() {
      AppData.init();
      this.renderUser();
      this.bindButtons();

      const pid = getQuery("problemId") || AppData.getLastProblemId();
      if (pid) {
        this.loadProblem(pid);
      } else {
        this.renderNoProblem();
      }
    },

    renderUser() {
      const u = AppData.user;
      setText("userLevel", `Lvl ${u.level ?? 1}`);
      setText("userPoints", String(u.points ?? 0));
      setText("userAvatar", u.avatar ?? "👤");
    },

    bindButtons() {
      byId("btnBackToMissions")?.addEventListener("click", () => (location.href = "../.idea/index.html"));

      byId("btnToggleSave")?.addEventListener("click", () => toggleBlock("savePanel"));
      byId("btnCancelSave")?.addEventListener("click", () => hide("savePanel"));
      byId("btnSaveNow")?.addEventListener("click", () => this.saveCode());

      byId("btnToggleHistory")?.addEventListener("click", () => this.toggleHistory());
      byId("btnCloseHistory")?.addEventListener("click", () => hide("historyPanel"));

      byId("btnRun")?.addEventListener("click", () => this.runCode());
      byId("btnSubmit")?.addEventListener("click", () => this.submitCode());
      byId("btnClear")?.addEventListener("click", () => this.clearCode());
    },

    loadProblem(problemId) {
      this.problemId = Number(problemId);
      this.problem = AppData.getProblemById(this.problemId);

      if (!this.problem) {
        this.renderNoProblem(true);
        return;
      }

      AppData.setLastProblemId(this.problemId);
      this.renderProblemSummary();
      this.renderHistory(); // preload list
    },

    renderNoProblem(notFound = false) {
      const box = byId("problemSummary");
      if (!box) return;

      box.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${notFound ? "❓" : "🧩"}</div>
          <p>${notFound ? "Không tìm thấy bài này." : "Chưa chọn bài. Quay lại trang nhiệm vụ để chọn."}</p>
        </div>
      `;
    },

    renderProblemSummary() {
      const p = this.problem;
      const box = byId("problemSummary");
      if (!box) return;

      box.innerHTML = `
        <div class="problem-detail-header">
          <h3 class="problem-detail-title">${escapeHtml(p.title)}</h3>
          <div class="problem-meta">
            <span class="problem-difficulty difficulty-${p.difficulty}">${p.difficulty}</span>
            <span class="problem-points">+${p.points} ⭐</span>
          </div>
        </div>

        <div class="problem-description">
          <strong>📝 Mô tả:</strong><br />
          ${escapeHtml(p.description).replace(/\n/g, "<br/>")}
        </div>

        ${(p.examples || [])
          .map(
            (ex, i) => `
              <div class="example-box">
                <strong>💡 Ví dụ ${i + 1}:</strong><br />
                <strong>Input:</strong> ${escapeHtml(ex.input || "")}<br />
                <strong>Output:</strong> ${escapeHtml(ex.output || "")}<br />
                ${ex.explanation ? `<strong>Giải thích:</strong> ${escapeHtml(ex.explanation)}` : ""}
              </div>
            `
          )
          .join("")}
      `;
    },

    toggleHistory() {
      const panel = byId("historyPanel");
      if (!panel) return;

      if (panel.style.display === "none") {
        this.renderHistory();
        panel.style.display = "block";
      } else {
        panel.style.display = "none";
      }
    },

    renderHistory() {
      const list = byId("historyList");
      if (!list) return;

      if (!this.problemId) {
        list.innerHTML = `<div class="empty-state"><p>Chưa chọn bài</p></div>`;
        return;
      }

      const items = AppData.getHistoryByProblem(this.problemId);
      if (items.length === 0) {
        list.innerHTML = `<div class="empty-state"><p>Chưa có lịch sử cho bài này</p></div>`;
        return;
      }

      list.innerHTML = items
        .map((h) => {
          const statusClass =
            h.status === "success"
              ? "status-success"
              : h.status === "failed"
              ? "status-failed"
              : "status-saved";
          const statusText =
            h.status === "success"
              ? "✅ Thành công"
              : h.status === "failed"
              ? "❌ Thất bại"
              : "💾 Đã lưu";

          return `
            <div class="history-item" data-hid="${h.id}">
              <div class="history-item-header">
                <span class="history-item-name">${escapeHtml(h.savedName || h.problemTitle || "Code")}</span>
                <span class="history-item-time">${new Date(h.timestamp).toLocaleString("vi-VN")}</span>
              </div>
              <div class="history-item-info">
                <span class="history-status ${statusClass}">${statusText}</span>
                <span>${escapeHtml(h.language || "")}</span>
                <button class="nav-tab" style="padding:8px 10px; font-size:12px" data-action="load">📥 Load</button>
              </div>
            </div>
          `;
        })
        .join("");

      list.onclick = (e) => {
        const btn = e.target.closest("button[data-action='load']");
        if (!btn) return;
        const item = e.target.closest(".history-item");
        const id = Number(item?.dataset.hid);
        this.loadHistoryToEditor(id);
      };
    },

    loadHistoryToEditor(historyId) {
      const entry = AppData.history.find((h) => h.id === Number(historyId));
      if (!entry) return;

      byId("codeInput").value = entry.code || "";
      byId("language").value = entry.language || "cpp";
      showResult(true, { message: "📥 Đã nạp code từ lịch sử." });
      hide("historyPanel");
    },

    saveCode() {
      if (!this.problem) return alert("Bạn chưa chọn bài!");
      const name = (byId("codeName").value || "").trim();
      const code = (byId("codeInput").value || "").trim();
      const language = byId("language").value;

      if (!name) return alert("Vui lòng nhập tên cho code!");
      if (!code) return alert("Code trống!");

      AppData.addHistory({
        problemId: this.problem.id,
        problemTitle: this.problem.title,
        language,
        code,
        status: "saved",
        savedName: name,
        result: null,
      });

      byId("codeName").value = "";
      hide("savePanel");
      this.renderHistory();
      showResult(true, { message: "💾 Đã lưu code!" });
    },

    runCode() {
      if (!this.problem) return alert("Bạn chưa chọn bài!");
      const code = (byId("codeInput").value || "").trim();
      const language = byId("language").value;

      if (!code) return alert("Vui lòng nhập code!");

      const res = AppData.mockRun(code, language);

      AppData.addHistory({
        problemId: this.problem.id,
        problemTitle: this.problem.title,
        language,
        code,
        status: res.ok ? "success" : "failed",
        savedName: null,
        result: res,
      });

      this.renderHistory();
      showResult(res.ok, res);
    },

    submitCode() {
      if (!this.problem) return alert("Bạn chưa chọn bài!");
      const code = (byId("codeInput").value || "").trim();
      const language = byId("language").value;

      if (!code) return alert("Vui lòng nhập code!");

      const res = AppData.mockSubmit(this.problem, code, language);

      AppData.addHistory({
        problemId: this.problem.id,
        problemTitle: this.problem.title,
        language,
        code,
        status: res.ok ? "success" : "failed",
        savedName: null,
        result: res,
      });

      this.renderUser();
      this.renderHistory();
      showResult(res.ok, res);
    },

    clearCode() {
      byId("codeInput").value = "";
      const rc = byId("resultContainer");
      if (rc) rc.classList.remove("show");
    },
  };

  function byId(id) { return document.getElementById(id); }

  function setText(id, value) {
    const el = byId(id);
    if (el) el.textContent = value;
  }

  function hide(id) {
    const el = byId(id);
    if (el) el.style.display = "none";
  }

  function toggleBlock(id) {
    const el = byId(id);
    if (!el) return;
    el.style.display = el.style.display === "none" ? "block" : "none";
  }

  function getQuery(key) {
    const url = new URL(window.location.href);
    return url.searchParams.get(key);
  }

  function showResult(ok, data) {
    const container = byId("resultContainer");
    if (!container) return;

    container.className = "result-container show";
    container.innerHTML = ok
      ? `
        <div class="result-box result-success">
          <div class="result-title">🎉 KẾT QUẢ</div>
          <div class="result-details">${data.message || "✅ OK"}</div>
        </div>
      `
      : `
        <div class="result-box result-error">
          <div class="result-title">❌ KẾT QUẢ</div>
          <div class="result-details">${data.message || "❌ Fail"}</div>
        </div>
      `;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  window.addEventListener("DOMContentLoaded", () => UI.init());
})();

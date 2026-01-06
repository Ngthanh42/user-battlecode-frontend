// submissions.js - OJ-style: submit + list + detail + comment + vote
(() => {
    "use strict";

    let selectedProblemId = null;
    let selectedSubmissionId = null;

    const $ = (id) => document.getElementById(id);

    const ESC = { "&": "&" + "amp;", "<": "&" + "lt;", ">": "&" + "gt;", '"': "&" + "quot;", "'": "&#" + "39;" };
    const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ESC[ch] || ch);

    function formatTime(iso) {
        try { return new Date(iso).toLocaleString("vi-VN"); } catch { return iso || ""; }
    }

    function getProblemIdFromUrl() {
        const url = new URL(location.href);
        const pid = url.searchParams.get("problemId");
        const n = Number(pid);
        return Number.isFinite(n) ? n : null;
    }

    function renderHeaderUser() {
        const u = Store.getActiveUser();
        $("userAvatar").textContent = u.avatar || "👤";
        $("userPoints").textContent = String(u.points || 0);
        $("userLevel").textContent = `Lvl ${Store.levelFromPoints(u.points || 0)}`;
    }

    function renderUserSelects() {
        const users = Store.getUsers();
        const active = Store.getActiveUser();

        const opts = users
            .map((u) => `<option value="${u.id}">${escapeHtml(u.avatar || "👤")} ${escapeHtml(u.handle)}</option>`)
            .join("");

        $("subAsUser").innerHTML = opts;
        $("commentAsUser").innerHTML = opts;
        $("subAsUser").value = String(active.id);
        $("commentAsUser").value = String(active.id);

        function onChange() {
            Store.setActiveUser(Number(this.value));
            renderHeaderUser();
            $("subAsUser").value = String(Store.getActiveUser().id);
            $("commentAsUser").value = String(Store.getActiveUser().id);

            renderSubmissions();
            if (selectedSubmissionId) renderSubmissionDetail(selectedSubmissionId);
        }

        $("subAsUser").addEventListener("change", onChange);
        $("commentAsUser").addEventListener("change", onChange);
    }

    function renderProblemSelect() {
        const probs = Store.getAllProblems();
        const sel = $("subProblem");

        sel.innerHTML = probs
            .map((p) => `<option value="${p.id}">${p.isUserCreated ? "👤 " : ""}${escapeHtml(p.title)}</option>`)
            .join("");

        if (selectedProblemId && probs.some((p) => p.id === selectedProblemId)) {
            sel.value = String(selectedProblemId);
        } else {
            selectedProblemId = Number(sel.value);
        }

        sel.addEventListener("change", () => {
            selectedProblemId = Number(sel.value);
            selectedSubmissionId = null;
            renderSubmissions();
            clearDetail();

            const url = new URL(location.href);
            url.searchParams.set("problemId", String(selectedProblemId));
            history.replaceState({}, "", url.toString());
        });
    }

    function renderSubmissions() {
        const list = $("subList");
        const subs = Store.listSubmissionsByProblem(selectedProblemId);

        if (!subs.length) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><p>Chưa có bài nộp.</p></div>`;
            return;
        }

        list.innerHTML = subs.map((s) => {
            const u = Store.getUserById(s.userId);
            const ok = s.verdict === "Accepted";
            return `
        <div class="sub-card" data-id="${s.id}">
          <div class="sub-top">
            <div>
              <b>${escapeHtml(u?.avatar || "👤")} ${escapeHtml(u?.handle || "Unknown")}</b>
              • <span class="sub-meta">${formatTime(s.createdAt)}</span>
            </div>
            <span class="badge ${ok ? "badge-ok" : "badge-bad"}">${escapeHtml(s.verdict)}</span>
          </div>
          <div class="sub-meta">Lang: ${escapeHtml(s.language)} • Runtime: ${s.runtimeMs}ms</div>
        </div>
      `;
        }).join("");
    }

    function clearDetail() {
        $("subDetail").innerHTML = `<div class="empty-state"><div class="empty-icon">💬</div><p>Chọn 1 bài nộp để xem và bình luận.</p></div>`;
        $("commentBox").style.display = "none";
        $("commentList").innerHTML = "";
    }

    function renderSubmissionDetail(id) {
        const s = Store.getSubmissionById(id);
        if (!s) return clearDetail();

        selectedSubmissionId = id;

        const u = Store.getUserById(s.userId);
        const p = Store.getProblemById(s.problemId);
        const ok = s.verdict === "Accepted";

        $("subDetail").innerHTML = `
      <div>
        <div class="sub-top">
          <div>
            <div><b>${escapeHtml(u?.avatar || "👤")} ${escapeHtml(u?.handle || "Unknown")}</b></div>
            <div class="sub-meta">${escapeHtml(p?.title || "")} • ${formatTime(s.createdAt)}</div>
          </div>
          <span class="badge ${ok ? "badge-ok" : "badge-bad"}">${escapeHtml(s.verdict)}</span>
        </div>

        <div class="sub-meta" style="margin-top:10px;">
          Lang: <b>${escapeHtml(s.language)}</b> • Runtime: <b>${s.runtimeMs}ms</b>
        </div>

        <div class="code-block">
          <pre><code>${escapeHtml(s.code)}</code></pre>
        </div>
      </div>
    `;

        $("commentBox").style.display = "block";
        renderComments();
    }

    function renderComments() {
        const list = $("commentList");
        const arr = Store.listComments(selectedSubmissionId);

        if (!arr.length) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">🗨️</div><p>Chưa có bình luận.</p></div>`;
            return;
        }

        // sort by votes desc then time asc
        arr.sort((a, b) => (b.votes - a.votes) || (a.createdAt > b.createdAt ? 1 : -1));

        list.innerHTML = arr.map((c) => {
            const u = Store.getUserById(c.userId);
            return `
        <div class="comment-item" data-id="${c.id}">
          <div class="vote-col">
            <button class="vote-btn" data-up="${c.id}">▲</button>
            <div class="vote-score">${c.votes || 0}</div>
            <button class="vote-btn" data-down="${c.id}">▼</button>
          </div>

          <div class="comment-main">
            <div class="comment-head">
              <div class="comment-author">${escapeHtml(u?.avatar || "👤")} ${escapeHtml(u?.handle || "Unknown")}</div>
              <div>${formatTime(c.createdAt)}</div>
            </div>
            <div class="comment-text">${escapeHtml(c.text)}</div>
          </div>
        </div>
      `;
        }).join("");
    }

    function bindEvents() {
        // click submission
        $("subList").addEventListener("click", (e) => {
            const card = e.target.closest(".sub-card");
            if (!card) return;
            renderSubmissionDetail(Number(card.dataset.id));
        });

        // load file
        $("btnLoadFile").addEventListener("click", async () => {
            const f = $("fileInput").files?.[0];
            if (!f) return alert("Chọn file trước!");
            const text = await f.text();
            $("subCode").value = text;
            $("runResult").textContent = "📎 Đã nạp file vào editor.";
        });

        // run demo
        $("btnRunCode").addEventListener("click", () => {
            const code = $("subCode").value.trim();
            if (!code) return alert("Code trống!");
            const ok = Math.random() > 0.2;
            $("runResult").innerHTML = ok
                ? `✅ Chạy thử OK (demo) • Runtime ~ ${Math.floor(Math.random() * 120) + 10}ms`
                : `❌ Lỗi khi chạy (demo) • Kiểm tra lại code.`;
        });

        // submit
        $("btnSubmitCode").addEventListener("click", () => {
            const code = $("subCode").value.trim();
            if (!code) return alert("Code trống!");
            const pid = Number($("subProblem").value);
            const lang = $("subLang").value;

            const sub = Store.addSubmission({ problemId: pid, language: lang, code });

            renderHeaderUser();
            renderSubmissions();
            renderSubmissionDetail(sub.id);

            $("runResult").innerHTML = `🚀 Đã submit • Verdict: <b>${sub.verdict}</b> • Runtime: <b>${sub.runtimeMs}ms</b>`;
        });

        $("btnSubClear").addEventListener("click", () => {
            $("subCode").value = "";
            $("runResult").textContent = "";
        });

        // post comment
        $("btnPostComment").addEventListener("click", () => {
            if (!selectedSubmissionId) return alert("Chọn bài nộp trước!");
            const text = $("commentInput").value.trim();
            if (!text) return alert("Bình luận trống!");
            Store.addComment(selectedSubmissionId, text);
            $("commentInput").value = "";
            renderComments();
        });

        // votes
        $("commentList").addEventListener("click", (e) => {
            const up = e.target?.dataset?.up;
            const down = e.target?.dataset?.down;
            if (up) {
                Store.voteComment(selectedSubmissionId, Number(up), +1);
                renderComments();
            }
            if (down) {
                Store.voteComment(selectedSubmissionId, Number(down), -1);
                renderComments();
            }
        });

        // back to problem
        $("btnBackToProblem").addEventListener("click", () => {
            const url = new URL("index.html", location.href);
            if (selectedProblemId) url.searchParams.set("problemId", String(selectedProblemId));
            location.href = url.toString();
        });
    }

    window.addEventListener("DOMContentLoaded", () => {
        Store.init();
        selectedProblemId = getProblemIdFromUrl() || Store.getAllProblems()[0]?.id || null;

        renderHeaderUser();
        renderUserSelects();
        renderProblemSelect();
        renderSubmissions();
        clearDetail();
        bindEvents();
    });
})();

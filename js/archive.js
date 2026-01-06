// archive.js - Project Archive (Playground + My challenges)
(() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    const ESC = { "&": "&" + "amp;", "<": "&" + "lt;", ">": "&" + "gt;", '"': "&" + "quot;", "'": "&#" + "39;" };
    const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ESC[ch] || ch);

    // ===== Auto-resize textarea =====
    function autoResize(el) {
        if (!el) return;
        el.style.height = "auto";
        const max = window.innerHeight * 0.6; // khớp 60vh
        el.style.height = Math.min(el.scrollHeight, max) + "px";
    }

    function bindAutoResize() {
        const ta = $("playCode");
        if (!ta) return;

        // Nếu bạn chưa gắn class trong HTML thì tự gắn để ăn đúng style
        ta.classList.add("code-editor");

        const handler = () => autoResize(ta);
        ta.addEventListener("input", handler);
        ta.addEventListener("change", handler);

        // resize đúng ngay khi load trang
        handler();

        // resize lại khi đổi kích thước cửa sổ
        window.addEventListener("resize", handler);
    }

    function renderHeaderUser() {
        const u = Store.getActiveUser();
        $("userAvatar").textContent = u.avatar || "👤";
        $("userPoints").textContent = String(u.points || 0);
        $("userLevel").textContent = `Lvl ${Store.levelFromPoints(u.points || 0)}`;
    }

    // ===== Playground =====
    function renderSnippets() {
        const list = $("savedPlayList");
        const arr = Store.listSnippets();

        if (!arr.length) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📂</div><p>Chưa có snippet nào.</p></div>`;
            return;
        }

        list.innerHTML = arr.map((s) => `
      <div class="problem-item" data-id="${s.id}">
        <div class="problem-title">💾 ${escapeHtml(s.name)}</div>
        <div class="problem-meta">
          <span class="badge">${escapeHtml(s.language)}</span>
          <span class="sub-meta">${new Date(s.createdAt).toLocaleString("vi-VN")}</span>
        </div>
        <div class="stack" style="margin-top:10px;">
          <button class="btn btn-mini" data-load="${s.id}">📥 Tải</button>
          <button class="btn btn-mini btn-danger" data-del="${s.id}">🗑️ Xóa</button>
        </div>
      </div>
    `).join("");
    }

    function runPlay() {
        const code = $("playCode").value.trim();
        if (!code) {
            $("playResult").textContent = "❌ Code trống.";
            return;
        }
        const ok = Math.random() > 0.2;
        $("playResult").innerHTML = ok
            ? `✅ Chạy thành công • Runtime ~ ${Math.floor(Math.random() * 120) + 10}ms`
            : `❌ Lỗi runtime (demo) • Hãy kiểm tra lại.`;
    }

    function savePlay() {
        const code = $("playCode").value.trim();
        if (!code) return alert("Code trống!");
        const name = prompt("Tên snippet:");
        if (!name) return;

        const language = $("playLang").value;
        Store.saveSnippet({ name, language, code });
        renderSnippets();
        alert("✅ Đã lưu snippet!");
    }

    function bindPlayground() {
        $("btnRunPlay").addEventListener("click", runPlay);
        $("btnSavePlay").addEventListener("click", savePlay);

        $("savedPlayList").addEventListener("click", (e) => {
            const loadId = e.target?.dataset?.load;
            const delId = e.target?.dataset?.del;

            if (loadId) {
                const s = Store.listSnippets().find((x) => x.id === Number(loadId));
                if (!s) return;
                $("playLang").value = s.language;
                $("playCode").value = s.code;
                $("playResult").textContent = "📥 Đã tải snippet.";
                autoResize($("playCode")); // ✅ tự nở cho vừa sau khi load snippet
            }

            if (delId) {
                if (!confirm("Xóa snippet này?")) return;
                Store.deleteSnippet(Number(delId));
                renderSnippets();
            }
        });
    }

    // ===== Challenges =====
    function badgeDifficulty(d) {
        if (d === "easy") return "badge badge-easy";
        if (d === "medium") return "badge badge-medium";
        return "badge badge-hard";
    }

    function renderMyChallenges() {
        const list = $("myChallenges");
        const all = Store.getAllProblems().filter((p) => p.isUserCreated);

        if (!all.length) {
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>Bạn chưa tạo thử thách nào.</p></div>`;
            return;
        }

        list.innerHTML = all.map((p) => `
      <div class="problem-item">
        <div class="problem-title">👤 ${escapeHtml(p.title)}</div>
        <div class="problem-meta">
          <span class="${badgeDifficulty(p.difficulty)}">${escapeHtml(p.difficulty)}</span>
          <span class="points">+${p.points} ⭐</span>
        </div>
        <div class="sub-meta" style="margin-top:8px;">${escapeHtml(p.description)}</div>
        <div class="stack" style="margin-top:10px;">
          <button class="btn btn-mini" data-play="${p.id}">🎯 Đi tới bài</button>
        </div>
      </div>
    `).join("");
    }

    function toggleCreate(show) {
        $("createForm").style.display = show ? "block" : "none";
    }

    function createChallenge() {
        const title = $("cTitle").value.trim();
        const difficulty = $("cDiff").value;
        const description = $("cDesc").value.trim();
        const points = Number($("cPts").value || 100);

        if (!title || !description) return alert("Thiếu tên hoặc mô tả!");

        const exRaw = $("cEx").value.trim().split("\n");
        const examples = [
            {
                input: exRaw[0] || "",
                output: exRaw[1] || "",
                explanation: exRaw[2] || "",
            },
        ];

        Store.createUserChallenge({ title, difficulty, description, examples, points });

        $("cTitle").value = "";
        $("cDesc").value = "";
        $("cEx").value = "";
        $("cPts").value = "100";

        toggleCreate(false);
        renderMyChallenges();
        alert("✅ Đã tạo thử thách! Nó sẽ xuất hiện ở trang Nhiệm vụ.");
    }

    function bindChallenges() {
        $("btnToggleCreate").addEventListener("click", () => toggleCreate($("createForm").style.display === "none"));
        $("btnCancel").addEventListener("click", () => toggleCreate(false));
        $("btnCreate").addEventListener("click", createChallenge);

        $("myChallenges").addEventListener("click", (e) => {
            const pid = e.target?.dataset?.play;
            if (!pid) return;
            const url = new URL("index.html", location.href);
            url.searchParams.set("problemId", String(pid));
            location.href = url.toString();
        });
    }

    window.addEventListener("DOMContentLoaded", () => {
        Store.init();
        renderHeaderUser();
        bindAutoResize();    // ✅ thêm dòng này
        bindPlayground();
        bindChallenges();
        renderSnippets();
        renderMyChallenges();
        toggleCreate(false);
    });
})();

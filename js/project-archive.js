/* project-archive.js - gộp Sân chơi + Thử thách của tôi */
(() => {
    function qs(sel){ return document.querySelector(sel); }
    function el(tag, cls){ const x=document.createElement(tag); if(cls) x.className=cls; return x; }
    function formatTime(iso){
        try { return new Date(iso).toLocaleString("vi-VN"); } catch { return iso; }
    }
    function escapeHtml(s){
        return String(s ?? "")
            .replaceAll("&","&amp;")
            .replaceAll("<","&lt;")
            .replaceAll(">","&gt;")
            .replaceAll('"',"&quot;")
            .replaceAll("'","&#039;");
    }

    function renderHeaderUser(){
        const u = Store.getActiveUser();
        qs("#userAvatar").textContent = u.avatar || "👤";
        qs("#userPoints").textContent = String(u.points || 0);
        qs("#userLevel").textContent = `Lvl ${Store.levelFromPoints(u.points || 0)}`;
    }

    function renderUserSelects(){
        const users = Store.getUsers();
        const active = Store.getActiveUser();

        const sel = qs("#asUser");
        sel.innerHTML = users.map(u => `<option value="${u.id}">${u.avatar || "👤"} ${u.handle}</option>`).join("");
        sel.value = String(active.id);

        sel.addEventListener("change", () => {
            Store.setActiveUser(Number(sel.value));
            renderHeaderUser();
            renderSnippets();
            renderMyChallenges();
        });
    }

    // Playground
    function showResult(success, msg){
        const box = qs("#pgResult");
        box.className = "result-container show";
        box.innerHTML = `
      <div class="result-box ${success ? "result-success" : "result-error"}">
        <div class="result-title">${success ? "🎉 OK" : "❌ Lỗi"}</div>
        <div class="result-details">${msg}</div>
      </div>
    `;
    }

    function renderSnippets(){
        const list = qs("#pgSavedList");
        const snippets = Store.getMySnippets();

        if (snippets.length === 0){
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><p>Chưa có snippet nào.</p></div>`;
            return;
        }

        list.innerHTML = snippets.map(s => `
      <div class="saved-item">
        <div class="saved-top">
          <div class="saved-name">💾 ${escapeHtml(s.name)}</div>
          <div class="saved-meta">${escapeHtml(s.language)} • ${formatTime(s.createdAt)}</div>
        </div>
        <div class="saved-actions">
          <button class="btn-small" data-load="${s.id}">📂 Tải</button>
          <button class="btn-small btn-danger" data-del="${s.id}">🗑️ Xóa</button>
        </div>
      </div>
    `).join("");

        list.onclick = (e) => {
            const loadId = e.target?.dataset?.load;
            const delId = e.target?.dataset?.del;
            if (loadId){
                const sn = snippets.find(x => x.id === Number(loadId));
                if (sn){
                    qs("#pgLang").value = sn.language;
                    qs("#pgCode").value = sn.code;
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }
            }
            if (delId){
                if (confirm("Xóa snippet này?")){
                    Store.deleteSnippet(Number(delId));
                    renderSnippets();
                }
            }
        };
    }

    function bindPlayground(){
        qs("#btnPgSave").addEventListener("click", () => {
            const code = qs("#pgCode").value || "";
            if (!code.trim()){
                alert("Code trống!");
                return;
            }
            const name = prompt("Nhập tên snippet:");
            if (!name) return;
            Store.saveSnippet({ name, code, language: qs("#pgLang").value });
            renderSnippets();
            alert("✅ Đã lưu snippet!");
        });

        qs("#btnPgRun").addEventListener("click", () => {
            const code = qs("#pgCode").value || "";
            if (!code.trim()){
                alert("Vui lòng nhập code!");
                return;
            }
            const ok = Math.random() > 0.2;
            showResult(ok, ok
                ? `✅ Chạy demo OK<br>⚡ Runtime: ${10 + Math.floor(Math.random()*120)}ms`
                : `❌ Demo lỗi: SyntaxError line ${1 + Math.floor(Math.random()*12)}`
            );
        });

        qs("#btnPgClear").addEventListener("click", () => {
            qs("#pgCode").value = "";
            qs("#pgResult").className = "result-container";
            qs("#pgResult").innerHTML = "";
        });
    }

    // Challenges
    function parseExampleText(text){
        const lines = String(text || "").split("\n").map(x => x.trim()).filter(Boolean);
        const ex = { input:"", output:"", explanation:"" };
        for (const line of lines){
            if (/^input\s*:/i.test(line)) ex.input = line.replace(/^input\s*:/i,"").trim();
            else if (/^output\s*:/i.test(line)) ex.output = line.replace(/^output\s*:/i,"").trim();
            else if (/^explanation\s*:/i.test(line)) ex.explanation = line.replace(/^explanation\s*:/i,"").trim();
            else {
                // fallback
                if (!ex.input) ex.input = line;
                else if (!ex.output) ex.output = line;
                else if (!ex.explanation) ex.explanation = line;
            }
        }
        return [ex];
    }

    function renderMyChallenges(){
        const list = qs("#myChallengeList");
        const arr = Store.getMyChallenges();

        if (arr.length === 0){
            list.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>Bạn chưa tạo thử thách nào.</p></div>`;
            return;
        }

        list.innerHTML = arr.map(c => `
      <div class="challenge-card">
        <div class="challenge-header">
          <h3>${escapeHtml(c.title)}</h3>
          <span class="problem-difficulty difficulty-${c.difficulty}">${c.difficulty}</span>
        </div>
        <div class="challenge-body">${escapeHtml(c.description)}</div>
        <div class="challenge-meta">
          <span>⭐ ${c.points} điểm</span>
          <span>📅 ${formatTime(c.createdAt)}</span>
        </div>
        <div class="challenge-actions">
          <button class="btn-small" data-open="${c.id}">🎯 Mở trong Nhiệm vụ</button>
          <button class="btn-small btn-danger" data-del="${c.id}">🗑️ Xóa</button>
        </div>
      </div>
    `).join("");

        list.onclick = (e) => {
            const openId = e.target?.dataset?.open;
            const delId = e.target?.dataset?.del;
            if (openId){
                const url = new URL("./index.html", location.href);
                url.searchParams.set("problemId", String(openId));
                location.href = url.toString();
            }
            if (delId){
                if (confirm("Xóa thử thách này? (sẽ xóa submissions/comments liên quan)")){
                    Store.deleteChallenge(Number(delId));
                    renderMyChallenges();
                }
            }
        };
    }

    function bindChallengeForm(){
        const box = qs("#createChallengeBox");
        const toggleBtn = qs("#btnToggleCreateChallenge");

        toggleBtn.addEventListener("click", () => {
            box.style.display = (box.style.display === "none" || !box.style.display) ? "block" : "none";
        });

        qs("#btnCancelChallenge").addEventListener("click", () => {
            box.style.display = "none";
        });

        qs("#btnCreateChallenge").addEventListener("click", () => {
            const title = qs("#chTitle").value.trim();
            const difficulty = qs("#chDiff").value;
            const points = Number(qs("#chPoints").value || 100);
            const desc = qs("#chDesc").value.trim();
            const exText = qs("#chEx").value.trim();

            if (!title || !desc){
                alert("Vui lòng nhập Tên + Mô tả!");
                return;
            }

            Store.createChallenge({
                title,
                difficulty,
                points: Number.isFinite(points) ? points : 100,
                description: desc,
                examples: parseExampleText(exText)
            });

            qs("#chTitle").value = "";
            qs("#chDesc").value = "";
            qs("#chEx").value = "";
            qs("#chPoints").value = "100";

            box.style.display = "none";
            renderMyChallenges();
            alert("✅ Đã tạo thử thách! (nó sẽ xuất hiện ở trang Nhiệm vụ)");
        });
    }

    window.addEventListener("DOMContentLoaded", () => {
        Store.init();
        renderHeaderUser();
        renderUserSelects();
        bindPlayground();
        bindChallengeForm();
        renderSnippets();
        renderMyChallenges();
    });
})();

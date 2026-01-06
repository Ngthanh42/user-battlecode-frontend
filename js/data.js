// data.js - Store + localStorage (web thuần)
(function () {
  "use strict";

  const LS = {
    USERS: "cb_users",
    ACTIVE_USER: "cb_active_user_id",
    PROBLEMS: "cb_problems",
    SUBMISSIONS: "cb_submissions",
    COMMENTS: "cb_comments",
    SNIPPETS: "cb_snippets",
  };

  const randId = () => Date.now() + Math.floor(Math.random() * 100000);

  function safeParse(json, fallback) {
    try {
      const v = JSON.parse(json);
      return v ?? fallback;
    } catch {
      return fallback;
    }
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function load(key, fallback) {
    return safeParse(localStorage.getItem(key), fallback);
  }
  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  const defaultUsers = [
    { id: 1, role: "player", handle: "CodeWarrior", email: "a@a.com", avatar: "👤", points: 0, is_active: true },
    { id: 2, role: "player", handle: "Alice", email: "alice@a.com", avatar: "🧠", points: 120, is_active: true },
    { id: 3, role: "player", handle: "Bob", email: "bob@a.com", avatar: "⚔️", points: 260, is_active: true },
    { id: 4, role: "organizer", handle: "Organizer", email: "org@a.com", avatar: "🧑‍💼", points: 0, is_active: true },
  ];

  const defaultProblems = [
    {
      id: 101,
      title: "Two Sum",
      difficulty: "easy",
      points: 100,
      description:
          "Cho mảng số nguyên nums và số nguyên target. Trả về chỉ số của 2 phần tử sao cho tổng bằng target.",
      examples: [
        { input: "nums = [2,7,11,15], target = 9", output: "[0,1]", explanation: "nums[0] + nums[1] = 9" },
      ],
      isUserCreated: false,
    },
    {
      id: 102,
      title: "Reverse String",
      difficulty: "easy",
      points: 100,
      description: "Viết hàm đảo ngược chuỗi ký tự.",
      examples: [{ input: 's = "hello"', output: '"olleh"', explanation: "" }],
      isUserCreated: false,
    },
    {
      id: 103,
      title: "Valid Parentheses",
      difficulty: "medium",
      points: 200,
      description: "Kiểm tra chuỗi ngoặc có hợp lệ không.",
      examples: [{ input: 's = "([])"', output: "true", explanation: "" }],
      isUserCreated: false,
    },
    {
      id: 104,
      title: "Median of Two Sorted Arrays",
      difficulty: "hard",
      points: 300,
      description: "Tìm trung vị của hai mảng đã sắp xếp.",
      examples: [{ input: "nums1=[1,3], nums2=[2]", output: "2.0", explanation: "" }],
      isUserCreated: false,
    },
  ];

  const Store = {
    init() {
      // Users
      const users = load(LS.USERS, null);
      if (!users || !Array.isArray(users) || users.length === 0) {
        save(LS.USERS, defaultUsers);
        save(LS.ACTIVE_USER, 1);
      }

      // Problems
      const probs = load(LS.PROBLEMS, null);
      if (!probs || !Array.isArray(probs) || probs.length === 0) {
        save(LS.PROBLEMS, defaultProblems);
      }

      // Others
      if (!localStorage.getItem(LS.SUBMISSIONS)) save(LS.SUBMISSIONS, []);
      if (!localStorage.getItem(LS.COMMENTS)) save(LS.COMMENTS, []);
      if (!localStorage.getItem(LS.SNIPPETS)) save(LS.SNIPPETS, []);
    },

    // ===== Users =====
    getUsers() {
      return load(LS.USERS, []);
    },
    getUserById(id) {
      return this.getUsers().find((u) => u.id === Number(id)) || null;
    },
    getActiveUser() {
      const activeId = Number(load(LS.ACTIVE_USER, 1));
      return this.getUserById(activeId) || this.getUsers()[0] || defaultUsers[0];
    },
    setActiveUser(id) {
      save(LS.ACTIVE_USER, Number(id));
    },
    levelFromPoints(points) {
      return Math.floor((Number(points) || 0) / 500) + 1;
    },
    addPoints(userId, pts) {
      const users = this.getUsers();
      const u = users.find((x) => x.id === Number(userId));
      if (!u) return;
      u.points = (u.points || 0) + (Number(pts) || 0);
      save(LS.USERS, users);
    },

    // ===== Problems =====
    getAllProblems() {
      return load(LS.PROBLEMS, []);
    },
    getProblemById(id) {
      return this.getAllProblems().find((p) => p.id === Number(id)) || null;
    },
    createUserChallenge({ title, difficulty, description, examples, points }) {
      const probs = this.getAllProblems();
      const u = this.getActiveUser();

      const newP = {
        id: randId(),
        title: title.trim(),
        difficulty,
        points: Number(points) || 100,
        description: description.trim(),
        examples: examples || [],
        isUserCreated: true,
        createdBy: u.id,
        createdAt: nowIso(),
        solvedCount: 0,
      };

      probs.push(newP);
      save(LS.PROBLEMS, probs);
      return newP;
    },

    // ===== Playground Snippets =====
    listSnippets() {
      return load(LS.SNIPPETS, []);
    },
    saveSnippet({ name, language, code }) {
      const arr = this.listSnippets();
      arr.unshift({
        id: randId(),
        name: name.trim(),
        language,
        code,
        createdAt: nowIso(),
      });
      save(LS.SNIPPETS, arr);
      return arr[0];
    },
    deleteSnippet(id) {
      const arr = this.listSnippets().filter((s) => s.id !== Number(id));
      save(LS.SNIPPETS, arr);
    },

    // ===== Submissions =====
    listSubmissions() {
      return load(LS.SUBMISSIONS, []);
    },
    listSubmissionsByProblem(problemId) {
      return this.listSubmissions()
          .filter((s) => s.problemId === Number(problemId))
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },
    getSubmissionById(id) {
      return this.listSubmissions().find((s) => s.id === Number(id)) || null;
    },
    addSubmission({ problemId, language, code }) {
      const subs = this.listSubmissions();
      const u = this.getActiveUser();

      // Fake judge result (để demo)
      const ok = Math.random() > 0.25;
      const verdict = ok ? "Accepted" : "Wrong Answer";
      const runtimeMs = Math.floor(Math.random() * 150) + 10;

      const s = {
        id: randId(),
        problemId: Number(problemId),
        userId: u.id,
        language,
        code,
        verdict,
        runtimeMs,
        createdAt: nowIso(),
      };

      subs.unshift(s);
      save(LS.SUBMISSIONS, subs);

      if (ok) {
        const p = this.getProblemById(problemId);
        if (p) this.addPoints(u.id, p.points || 0);
      }

      return s;
    },

    // ===== Comments =====
    listAllComments() {
      return load(LS.COMMENTS, []);
    },
    listComments(submissionId) {
      return this.listAllComments()
          .filter((c) => c.submissionId === Number(submissionId))
          .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
    },
    addComment(submissionId, text) {
      const all = this.listAllComments();
      const u = this.getActiveUser();
      const c = {
        id: randId(),
        submissionId: Number(submissionId),
        userId: u.id,
        text: String(text || "").trim(),
        votes: 0,
        createdAt: nowIso(),
      };
      all.push(c);
      save(LS.COMMENTS, all);
      return c;
    },
    voteComment(submissionId, commentId, delta) {
      const all = this.listAllComments();
      const c = all.find((x) => x.id === Number(commentId) && x.submissionId === Number(submissionId));
      if (!c) return;
      c.votes = (c.votes || 0) + (delta > 0 ? 1 : -1);
      save(LS.COMMENTS, all);
    },
  };

  window.Store = Store;
})();

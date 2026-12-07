(function () {
  var STORAGE_KEY = "dv-portfolio-unlocks-v2";
  var FRESH_KEY = "dv-portfolio-fresh-v2";
  localStorage.removeItem("dv-portfolio-unlocks");
  localStorage.removeItem("dv-portfolio-fresh");
  var PROJECTS = ["shopchef", "wikipedia", "financial-aura", "franksrooms"];
  var EMAIL = "vasilevadarija@gmail.com";

  var KINETIC_WORDS = [
    { word: "sketch", article: "a" },
    { word: "draft", article: "a" },
    { word: "idea", article: "an" },
    { word: "outline", article: "an" },
    { word: "mockup", article: "a" }
  ];
  var BEFORE_SUBS = [
    "I’m Darija Vasileva, a UX designer focused on thoughtful research, accessibility, and effortless simplicity.",
    "Open all four projects below and click \"Reveal Final Outcome\" inside each page to bring the website to life."
  ];
  var AFTER_TITLE = "All 4 designs unlocked!";

  function readUnlocks() {
    var empty = { shopchef: false, wikipedia: false, "financial-aura": false, franksrooms: false };
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      PROJECTS.forEach(function (id) {
        empty[id] = Boolean(raw[id]);
      });
    } catch (error) {
      return empty;
    }
    return empty;
  }

  function writeUnlocks(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function readFresh() {
    try {
      var raw = JSON.parse(localStorage.getItem(FRESH_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (error) {
      return [];
    }
  }

  function writeFresh(list) {
    localStorage.setItem(FRESH_KEY, JSON.stringify(list));
  }

  function countUnlocked(state) {
    return PROJECTS.filter(function (id) {
      return state[id];
    }).length;
  }

  function applyShell(state) {
    var complete = countUnlocked(state) === PROJECTS.length;
    document.body.classList.toggle("is-complete", complete);
    document.body.dataset.unlocked = String(countUnlocked(state));
    document.querySelectorAll(".blob").forEach(function (blob) {
      blob.classList.toggle("is-on", Boolean(state[blob.dataset.project]));
    });
    var reset = document.getElementById("reset-btn");
    if (reset) reset.hidden = !complete;
    return complete;
  }

  function renderKineticTitle(title) {
    if (title.dataset.kinetic === "ready" && title.querySelector(".hero-word")) return;
    var article = document.createElement("span");
    article.className = "hero-article";
    var word = document.createElement("button");
    word.type = "button";
    word.className = "hero-word";
    title.replaceChildren(
      document.createTextNode("Every good UX project starts as "),
      article,
      document.createTextNode(" "),
      word,
      document.createTextNode(".")
    );
    var index = 0;
    var touch = false;
    function show(next, animate) {
      index = next;
      var item = KINETIC_WORDS[index];
      article.textContent = item.article;
      word.textContent = item.word;
      word.setAttribute("aria-label", "Change the last word. Current word: " + item.word + ".");
      word.classList.remove("is-changing");
      if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      window.requestAnimationFrame(function () {
        word.classList.add("is-changing");
      });
    }
    show(0, false);
    function advance() {
      show((index + 1) % KINETIC_WORDS.length, true);
    }
    title.addEventListener("mouseenter", function () {
      if (touch) return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      advance();
    });
    word.addEventListener("touchend", function (event) {
      touch = true;
      advance();
      event.preventDefault();
    });
    word.addEventListener("click", function (event) {
      if (event.detail === 0) advance();
    });
    title.dataset.kinetic = "ready";
  }

  function setHero(complete) {
    var title = document.getElementById("hero-title");
    var sub = document.getElementById("hero-sub");
    if (!title || !sub) return;
    if (complete) {
      title.dataset.kinetic = "";
      title.textContent = AFTER_TITLE;
    } else {
      renderKineticTitle(title);
    }
    sub.replaceChildren.apply(
      sub,
      BEFORE_SUBS.map(function (line) {
        var p = document.createElement("p");
        p.className = "hero-sub";
        p.textContent = line;
        return p;
      })
    );
  }

  function renderCards(state, fresh) {
    document.querySelectorAll(".card").forEach(function (card) {
      var id = card.dataset.project;
      if (!state[id]) {
        card.classList.remove("is-unlocked");
        return;
      }
      if (fresh && fresh.has(id)) {
        card.classList.remove("is-unlocked");
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            card.classList.add("is-unlocked");
          });
        });
        return;
      }
      card.classList.add("is-unlocked");
    });
  }

  function renderHome(state, fresh, animateHero) {
    var complete = applyShell(state);
    renderCards(state, fresh);
    if (complete && animateHero) {
      setHero(false);
      window.setTimeout(function () {
        setHero(true);
      }, 720);
      return;
    }
    setHero(complete);
  }

  function initHome() {
    var freshList = readFresh();
    var fresh = new Set(freshList);
    if (freshList.length) writeFresh([]);
    var state = readUnlocks();
    var animateHero = fresh.size > 0 && countUnlocked(state) === PROJECTS.length;
    renderHome(state, fresh, animateHero);

    var reset = document.getElementById("reset-btn");
    if (reset) {
      reset.addEventListener("click", function () {
        var cleared = { shopchef: false, wikipedia: false, "financial-aura": false, franksrooms: false };
        writeUnlocks(cleared);
        writeFresh([]);
        renderHome(cleared, new Set(), false);
      });
    }
  }

  function initCaseStudy() {
    var projectId = document.body.dataset.project;
    var revealBtn = document.getElementById("reveal-btn");
    var returnBtn = document.getElementById("return-btn");
    var note = document.getElementById("return-note");
    if (!projectId || !revealBtn || !returnBtn) return;

    applyShell(readUnlocks());

    function unlockReturn(announce) {
      returnBtn.disabled = false;
      returnBtn.classList.remove("is-locked");
      returnBtn.setAttribute("aria-disabled", "false");
      if (announce && note) note.textContent = "Return to Home is now available.";
    }

    if (readUnlocks()[projectId]) unlockReturn(false);

    revealBtn.addEventListener("click", function () {
      var url = revealBtn.getAttribute("data-prototype");
      var state = readUnlocks();
      state[projectId] = true;
      writeUnlocks(state);
      var fresh = readFresh().filter(function (id) {
        return id !== projectId;
      });
      fresh.push(projectId);
      writeFresh(fresh);
      applyShell(state);

      if (!returnBtn.disabled) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }

      var left = false;
      var done = false;

      function finish() {
        if (done) return;
        done = true;
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("blur", onBlur);
        window.removeEventListener("focus", onFocus);
        unlockReturn(true);
      }

      function onVis() {
        if (document.visibilityState === "hidden") left = true;
        if (document.visibilityState === "visible" && left) finish();
      }

      function onBlur() {
        left = true;
      }

      function onFocus() {
        if (left) finish();
      }

      document.addEventListener("visibilitychange", onVis);
      window.addEventListener("blur", onBlur);
      window.addEventListener("focus", onFocus);
      window.open(url, "_blank", "noopener,noreferrer");
      if (document.visibilityState === "hidden") left = true;

      window.setTimeout(function () {
        if (!done && !left && document.visibilityState === "visible") finish();
      }, 900);
    });

    returnBtn.addEventListener("click", function () {
      if (returnBtn.disabled) return;
      window.location.href = "index.html";
    });
  }

  function fallbackCopy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.left = "-9999px";
    document.body.appendChild(field);
    field.select();
    document.execCommand("copy");
    field.remove();
  }

  function initCopy() {
    var button = document.getElementById("copy-email");
    if (!button) return;
    var label = button.querySelector(".contact-label");
    var timer = 0;

    button.addEventListener("click", function () {
      var done = function () {
        if (!label) return;
        label.textContent = "Copied to clipboard ✓";
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          label.textContent = EMAIL;
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(EMAIL).then(done).catch(function () {
          fallbackCopy(EMAIL);
          done();
        });
        return;
      }

      fallbackCopy(EMAIL);
      done();
    });
  }

  function initScrollProgress() {
    if (!document.body.classList.contains("page-case")) return;
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Page progress");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    bar.setAttribute("aria-valuenow", "0");
    var fill = document.createElement("span");
    fill.className = "scroll-progress-fill";
    var label = document.createElement("span");
    label.className = "scroll-progress-label";
    label.textContent = "0%";
    bar.append(fill, label);
    document.body.prepend(bar);

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.round((doc.scrollTop / max) * 100) : 0;
      pct = Math.max(0, Math.min(100, pct));
      fill.style.width = pct + "%";
      label.textContent = pct + "%";
      bar.setAttribute("aria-valuenow", String(pct));
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  applyShell(readUnlocks());
  initCopy();

  if (document.body.dataset.page === "home") initHome();
  if (document.body.dataset.project) {
    initCaseStudy();
    initScrollProgress();
  }

  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    if (document.body.dataset.page === "home") {
      renderHome(readUnlocks(), new Set(), false);
      return;
    }
    applyShell(readUnlocks());
  });
})();

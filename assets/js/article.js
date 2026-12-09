/* ============================================
   LifeSyncWell - article.js
   Hero reveal, TOC scroll-spy, pull-quote and
   figure reveals, callout draw-in.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    function initHero() {
        if (!window.gsap || reduceMotion) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(".article-hero__crumbs", { y: 10, opacity: 0, duration: 0.45 }, "-=0.3")
          .from(".article-hero__title", { y: 26, opacity: 0, duration: 0.85 }, "-=0.25")
          .from(".article-hero__standfirst", { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
          .from(".article-hero__byline", { y: 12, opacity: 0, duration: 0.5 }, "-=0.4")
          .from(".article-figure--hero img", { scale: 1.06, opacity: 0, duration: 1.1, ease: "power2.out" }, "-=0.8");
    }

    function initTocSpy() {
        var toc = document.querySelector(".article-toc");
        if (!toc) return;
        var links = Array.prototype.slice.call(toc.querySelectorAll("a"));
        var targets = links.map(function (a) {
            return document.getElementById(a.getAttribute("href").slice(1));
        }).filter(Boolean);

        function onScroll() {
            var pos = window.scrollY + 160;
            var current = -1;
            targets.forEach(function (t, i) {
                if (t.offsetTop <= pos) current = i;
            });
            links.forEach(function (a, i) {
                a.classList.toggle("is-active", i === current);
            });
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    function initReveals() {
        if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;

        if (window.SplitText) {
            document.querySelectorAll(".article-body h2").forEach(function (el) {
                var split = new SplitText(el, { type: "lines" });
                gsap.from(split.lines, {
                    yPercent: 105, opacity: 0, duration: 0.6, ease: "power3.out",
                    scrollTrigger: { trigger: el, start: "top 90%", once: true }
                });
            });
        }

        gsap.utils.toArray(".article-callout, .article-quote").forEach(function (el) {
            gsap.from(el, {
                x: -10, opacity: 0, duration: 0.5, ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true }
            });
        });

        gsap.from(".article-video", {
            y: 24, opacity: 0, duration: 0.6, ease: "power2.out",
            scrollTrigger: { trigger: ".article-video", start: "top 90%", once: true }
        });

        gsap.from(".article-author-card", {
            y: 18, opacity: 0, duration: 0.55, ease: "power2.out",
            scrollTrigger: { trigger: ".article-author-card", start: "top 92%", once: true }
        });
    }

    /* ---------- Inline video ---------- */
    function initVideo() {
        var figure = document.querySelector(".article-video");
        if (!figure) return;
        var poster = figure.querySelector(".article-video__poster");
        if (!poster) return;
        poster.addEventListener("click", function () {
            var src = figure.getAttribute("data-video-src");
            if (!src) return;
            var video = document.createElement("video");
            video.controls = true;
            video.autoplay = true;
            video.playsInline = true;
            video.setAttribute("preload", "auto");
            video.src = src;
            video.addEventListener("error", function () {
                // If the file can't play, restore the poster — never leave a dead frame.
                if (video.parentNode) video.parentNode.removeChild(video);
                poster.style.display = "";
            });
            poster.style.display = "none";
            figure.insertBefore(video, poster);
            video.focus();
        });
    }

    /* ---------- Share ---------- */
    function initShare() {
        var btn = document.getElementById("articleShare");
        var label = document.getElementById("shareLabel");
        if (!btn) return;
        btn.addEventListener("click", function () {
            var data = { title: document.title, url: window.location.href };
            if (navigator.share) {
                navigator.share(data).catch(function () { });
                return;
            }
            var done = function () {
                if (!label) return;
                label.textContent = "Copied!";
                window.setTimeout(function () { label.textContent = "Share"; }, 2000);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(data.url).then(done).catch(done);
            } else {
                done();
            }
        });
    }

    /* ---------- Comments (client-side, localStorage) ---------- */
    var COMMENTS_KEY = "lsw-comments-v1";
    var ARTICLE_KEY = window.location.pathname.replace(/^.*\//, "") || "article.html";
    var SEED_COMMENTS = [
        {
            name: "Chinedu O.",
            body: "The strain-vs-species point needs to be said louder. Half the probiotic ads I see list a species and quietly leave the strain off the front of the bottle.",
            likes: 12
        },
        {
            name: "Marielle T.",
            body: "Started the prebiotic-first approach after this piece — six weeks in, and the bloating finally moved. Anecdote acknowledged, but the boring advice really was it.",
            likes: 7
        }
    ];

    function loadComments() {
        var store = {};
        try {
            store = JSON.parse(window.localStorage.getItem(COMMENTS_KEY) || "{}");
        } catch (e) {
            store = {};
        }
        if (!Array.isArray(store[ARTICLE_KEY])) {
            store[ARTICLE_KEY] = SEED_COMMENTS.map(function (c, i) {
                return {
                    id: "seed" + i,
                    name: c.name,
                    body: c.body,
                    ts: Date.now() - (i + 1) * 36e5 * 20,
                    likes: c.likes,
                    liked: false
                };
            });
            try {
                window.localStorage.setItem(COMMENTS_KEY, JSON.stringify(store));
            } catch (e) { /* private mode: still render seeds */ }
        }
        return store;
    }

    function saveStore(store) {
        try {
            window.localStorage.setItem(COMMENTS_KEY, JSON.stringify(store));
        } catch (e) { /* ignore */ }
    }

    function relativeTime(ts) {
        var diff = Math.max(0, Date.now() - ts);
        var mins = Math.floor(diff / 6e4);
        if (mins < 1) return "just now";
        if (mins < 60) return mins + "m ago";
        var hours = Math.floor(mins / 60);
        if (hours < 24) return hours + "h ago";
        var days = Math.floor(hours / 24);
        if (days < 30) return days + "d ago";
        return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    function initials(name) {
        return name.trim().split(/\s+/).slice(0, 2).map(function (w) {
            return w.charAt(0).toUpperCase();
        }).join("");
    }

    function commentNode(c, index) {
        var li = document.createElement("li");
        li.className = "comment";
        li.setAttribute("data-id", c.id);

        var avatar = document.createElement("span");
        avatar.className = "comment__avatar" + (index % 2 ? " comment__avatar--alt" : "");
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = initials(c.name);

        var main = document.createElement("div");
        main.className = "comment__main";

        var head = document.createElement("div");
        head.className = "comment__head";
        var nameEl = document.createElement("span");
        nameEl.className = "comment__name";
        nameEl.textContent = c.name;
        var timeEl = document.createElement("span");
        timeEl.className = "comment__time";
        timeEl.textContent = relativeTime(c.ts);
        head.appendChild(nameEl);
        head.appendChild(timeEl);

        var body = document.createElement("p");
        body.className = "comment__body";
        body.textContent = c.body;

        var like = document.createElement("button");
        like.type = "button";
        like.className = "comment__like" + (c.liked ? " is-liked" : "");
        like.setAttribute("aria-pressed", c.liked ? "true" : "false");
        like.innerHTML = '<i class="' + (c.liked ? "ri-heart-3-fill" : "ri-heart-3-line") +
            '" aria-hidden="true"></i> <span>' + c.likes + "</span>";
        like.addEventListener("click", function () {
            var store = loadComments();
            var list = store[ARTICLE_KEY] || [];
            var target = list.find(function (x) { return x.id === c.id; });
            if (!target) return;
            target.liked = !target.liked;
            target.likes = Math.max(0, (target.likes || 0) + (target.liked ? 1 : -1));
            saveStore(store);
            c = target;
            like.classList.toggle("is-liked", target.liked);
            like.setAttribute("aria-pressed", target.liked ? "true" : "false");
            like.innerHTML = '<i class="' + (target.liked ? "ri-heart-3-fill" : "ri-heart-3-line") +
                '" aria-hidden="true"></i> <span>' + target.likes + "</span>";
            if (window.gsap && !reduceMotion) {
                gsap.fromTo(like, { scale: 1.15 }, { scale: 1, duration: 0.3, ease: "power2.out" });
            }
        });

        main.appendChild(head);
        main.appendChild(body);
        main.appendChild(like);
        li.appendChild(avatar);
        li.appendChild(main);
        return li;
    }

    function initComments() {
        var listEl = document.getElementById("commentList");
        if (!listEl) return;
        var emptyEl = document.getElementById("commentEmpty");
        var countEl = document.getElementById("commentCount");
        var form = document.getElementById("commentForm");
        var errorEl = document.getElementById("commentError");
        var nameInput = document.getElementById("commentName");
        var bodyInput = document.getElementById("commentBody");
        var store = loadComments();

        function render() {
            var list = store[ARTICLE_KEY] || [];
            listEl.innerHTML = "";
            list.slice().sort(function (a, b) { return b.ts - a.ts; }).forEach(function (c, i) {
                listEl.appendChild(commentNode(c, i));
            });
            if (countEl) countEl.textContent = String(list.length);
            if (emptyEl) emptyEl.hidden = list.length > 0;
        }
        render();

        if (!form) return;
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var name = (nameInput.value || "").trim();
            var body = (bodyInput.value || "").trim();
            if (!name || !body) {
                errorEl.hidden = false;
                if (window.gsap && !reduceMotion) {
                    gsap.fromTo(errorEl, { x: -5 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.4)" });
                }
                (!name ? nameInput : bodyInput).focus();
                return;
            }
            errorEl.hidden = true;
            var comment = {
                id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                name: name.slice(0, 60),
                body: body.slice(0, 2000),
                ts: Date.now(),
                likes: 0,
                liked: false
            };
            var list = store[ARTICLE_KEY] || (store[ARTICLE_KEY] = []);
            list.push(comment);
            saveStore(store);

            var node = commentNode(comment, 0);
            listEl.insertBefore(node, listEl.firstChild);
            if (countEl) countEl.textContent = String(list.length);
            if (emptyEl) emptyEl.hidden = true;
            bodyInput.value = "";
            if (window.gsap && !reduceMotion) {
                gsap.from(node, { y: -12, opacity: 0, duration: 0.45, ease: "power2.out" });
            }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        var printBtn = document.getElementById("articlePrint");
        if (printBtn) {
            printBtn.addEventListener("click", function () { window.print(); });
        }
        initHero();
        initTocSpy();
        initReveals();
        initVideo();
        initShare();
        initComments();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

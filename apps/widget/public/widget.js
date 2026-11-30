(function () {
	"use strict";
	const k = ["askly:open", "askly:close", "askly:toggle"],
		E = (e) => ({ v: 1, type: e }),
		L = (e) => {
			if (typeof e != "object" || e === null) return !1;
			const { v: i, type: t } = e;
			return i === 1 && typeof t == "string" && k.includes(t);
		},
		r = {
			WIDGET_URL: "https://askly-widget.vercel.app",
			DEFAULT_POSITION: "bottom-right",
		},
		y = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
</svg>`,
		S = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`;
	(() => {
		let e = null,
			i = null,
			t = null,
			d = !1,
			c = !1,
			o = null,
			s = null,
			l = r.DEFAULT_POSITION;
		const u = document.currentScript;
		if (u)
			(s = u.getAttribute("data-organization-id")),
				(l = u.getAttribute("data-position") || r.DEFAULT_POSITION);
		else {
			const n = document.querySelectorAll('script[src*="embed"]'),
				a = Array.from(n).find((f) => f.hasAttribute("data-organization-id"));
			a &&
				((s = a.getAttribute("data-organization-id")),
				(l = a.getAttribute("data-position") || r.DEFAULT_POSITION));
		}
		if (!s) {
			console.error("Askly Widget: data-organization-id attribute is required");
			return;
		}
		function h() {
			document.readyState === "loading"
				? document.addEventListener("DOMContentLoaded", b)
				: b();
		}
		function b() {
			(t = document.createElement("button")),
				(t.id = "askly-widget-button"),
				(t.type = "button"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				(t.innerHTML = y),
				(t.style.cssText = `
      position: fixed;
      ${l === "bottom-right" ? "right: 20px;" : "left: 20px;"}
      bottom: 20px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      border: none;
      cursor: pointer;
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(59, 130, 246, 0.35);
      transition: all 0.2s ease;
    `),
				t.addEventListener("click", x),
				t.addEventListener("mouseenter", () => {
					t && (t.style.transform = "scale(1.05)");
				}),
				t.addEventListener("mouseleave", () => {
					t && (t.style.transform = "scale(1)");
				}),
				document.body.appendChild(t),
				(i = document.createElement("div")),
				(i.id = "askly-widget-container"),
				(i.style.cssText = `
      position: fixed;
      ${l === "bottom-right" ? "right: 20px;" : "left: 20px;"}
      bottom: 90px;
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px);
      max-height: calc(100vh - 110px);
      z-index: 999998;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      display: none;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
    `),
				(e = document.createElement("iframe")),
				(e.title = "Askly support chat"),
				(e.loading = "lazy"),
				e.setAttribute(
					"sandbox",
					"allow-scripts allow-forms allow-same-origin",
				),
				(e.style.cssText = `
      width: 100%;
      height: 100%;
      border: none;
    `),
				(e.allow = "microphone; clipboard-read; clipboard-write"),
				i.appendChild(e),
				document.body.appendChild(i),
				window.addEventListener("message", m);
		}
		function T() {
			if (!s) throw new Error("Askly Widget: organization id is required");
			const n = new URLSearchParams();
			return n.append("organizationId", s), `${r.WIDGET_URL}?${n.toString()}`;
		}
		function m(n) {
			let a;
			try {
				a = new URL(r.WIDGET_URL).origin;
			} catch (O) {
				console.error("Askly Widget: Invalid WIDGET_URL configuration", O);
				return;
			}
			const f = n.origin === window.location.origin && n.source === window,
				_ = n.origin === a && e !== null && n.source === e.contentWindow;
			if (!(!f && !_) && L(n.data))
				switch (n.data.type) {
					case "askly:open":
						p();
						break;
					case "askly:close":
						g();
						break;
					case "askly:toggle":
						x();
						break;
				}
		}
		function w(n) {
			if (!(!c || !e?.contentWindow))
				try {
					e.contentWindow.postMessage(E(n), new URL(r.WIDGET_URL).origin);
				} catch {
					return;
				}
		}
		function x() {
			d ? g() : p();
		}
		function p() {
			i &&
				t &&
				((d = !0),
				o && (clearTimeout(o), (o = null)),
				!c && e && ((e.src = T()), (c = !0)),
				(i.style.display = "block"),
				(o = setTimeout(() => {
					i && ((i.style.opacity = "1"), (i.style.transform = "translateY(0)"));
				}, 10)),
				(t.innerHTML = S),
				t.setAttribute("aria-label", "Close Askly support chat"),
				t.setAttribute("aria-expanded", "true"),
				w("askly:open"));
		}
		function g() {
			i &&
				t &&
				((d = !1),
				o && (clearTimeout(o), (o = null)),
				(i.style.opacity = "0"),
				(i.style.transform = "translateY(10px)"),
				(o = setTimeout(() => {
					i && (i.style.display = "none");
				}, 300)),
				(t.innerHTML = y),
				(t.style.background = "#3b82f6"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				w("askly:close"));
		}
		function A() {
			window.removeEventListener("message", m),
				o && (clearTimeout(o), (o = null)),
				i && (i.remove(), (i = null), (e = null)),
				t && (t.remove(), (t = null)),
				(c = !1),
				(d = !1);
		}
		function I(n) {
			A(),
				n.organizationId && (s = n.organizationId),
				n.position && (l = n.position),
				h();
		}
		const v = { init: I, show: p, hide: g, destroy: A };
		(window.AsklyWidget = v), h();
	})();
})();

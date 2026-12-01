// ───────────────── Résolution du projet via l'URL propre (/sora) ou ?slug= ─────────────────
const isLocalFile = window.location.protocol === "file:";
const getProjectHref = (slug) => (isLocalFile ? `${slug}.html` : `/${slug}`);
const homeHref = isLocalFile ? "index.html" : "/";

const params = new URLSearchParams(window.location.search);
const pathSegment = window.location.pathname
	.replace(/\/+$/, "")
	.split("/")
	.pop()
	.replace(/\.html$/i, "");
const slug = params.get("slug") || pathSegment;

const index = PROJECTS.findIndex((p) => p.slug === slug);
const project = index === -1 ? PROJECTS[0] : PROJECTS[index];
const currentIndex = index === -1 ? 0 : index;

if (!isLocalFile && (window.location.pathname !== `/${project.slug}` || window.location.search)) {
	window.history.replaceState(null, "", `/${project.slug}`);
}

const prevProject = PROJECTS[(currentIndex - 1 + PROJECTS.length) % PROJECTS.length];
const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];

document.title = `${project.title} · Nawfal Sabi`;

let canonical = document.querySelector('link[rel="canonical"]');
if (!canonical) {
	canonical = document.createElement("link");
	canonical.rel = "canonical";
	document.head.appendChild(canonical);
}
canonical.href = `https://nawfalsabi.me/${project.slug}`;

const closeLink = document.getElementById("project-close");
if (closeLink) closeLink.href = homeHref;
document.getElementById("project-prev").href = getProjectHref(prevProject.slug);
document.getElementById("project-next").href = getProjectHref(nextProject.slug);

const metaEl = document.getElementById("project-meta");
const descriptionEl = document.getElementById("project-description");
const titleEl = document.getElementById("project-title");
const subtitleEl = document.getElementById("project-subtitle");

let quoteBox = null;

function renderProjectCopy(lang) {
	const isEn = lang === "en";
	const t = isEn && project.en ? project.en : project;
	localStorage.setItem("lang", isEn ? "en" : "fr");
	document.documentElement.lang = isEn ? "en" : "fr";

	document.title = `${project.title} · Nawfal Sabi`;
	titleEl.textContent = project.title;
	subtitleEl.textContent = t.subtitle || project.subtitle;

	descriptionEl.innerHTML = "";
	(t.description || project.description).forEach((paragraph) => {
		const p = document.createElement("p");
		p.textContent = paragraph;
		descriptionEl.appendChild(p);
	});

	const labels = isEn
		? { client: "Client", collaborators: "Collaborators", role: "Role", theme: "Theme", year: "Year", live: "Live site" }
		: { client: "Client", collaborators: "Collaborateurs", role: "Rôle", theme: "Thème", year: "Année", live: "Site live" };

	metaEl.innerHTML = "";
	const metaRows = [
		[labels.client, t.client || project.client],
		[labels.collaborators, t.collaborators || project.collaborators],
		[labels.role, t.role || project.role],
		[labels.theme, t.theme || project.theme],
		[labels.year, project.year],
	].filter(([, value]) => value && value !== "—");
	metaRows.forEach(([label, value]) => {
		const p = document.createElement("p");
		p.innerHTML = `${label} : <span>${value}</span>`;
		metaEl.appendChild(p);
	});

	if (project.liveUrl) {
		const p = document.createElement("p");
		const label = project.liveLabel || project.liveUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") + " ↗";
		p.innerHTML = `${labels.live} : <a href="${project.liveUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
		metaEl.appendChild(p);
	}

	if (quoteBox) {
		quoteBox.textContent = t.quote || project.quote;
	}

	document.querySelectorAll(".lang-toggle [data-lang]").forEach((el) => {
		el.classList.toggle("is-active", el.dataset.lang === (isEn ? "en" : "fr"));
	});
}

renderProjectCopy(localStorage.getItem("lang") || "fr");

document.querySelectorAll(".lang-toggle").forEach((btn) => {
	btn.addEventListener("click", () => {
		const nextLang = localStorage.getItem("lang") === "en" ? "fr" : "en";
		renderProjectCopy(nextLang);
	});
});

const mediaGrid = document.getElementById("project-media-grid");
let lightboxOverlay = null;
let lightboxImg = null;

if (project.lightbox) {
	lightboxOverlay = document.createElement("div");
	lightboxOverlay.className = "lightbox-overlay";
	lightboxOverlay.innerHTML = `<button type="button" class="lightbox-close">Close [Esc]</button><img class="lightbox-img" alt="" />`;
	document.body.appendChild(lightboxOverlay);
	lightboxImg = lightboxOverlay.querySelector(".lightbox-img");

	const closeLightbox = () => lightboxOverlay.classList.remove("is-open");
	lightboxOverlay.addEventListener("click", (e) => {
		if (e.target === lightboxOverlay || e.target.closest(".lightbox-close")) {
			closeLightbox();
		}
	});
}

project.images.forEach((image, index) => {
	const figure = document.createElement("div");
	figure.className = "project-media";
	if (image.fullWidth) {
		figure.classList.add("project-media-full");
	}

	const media = document.createElement(image.type === "video" ? "video" : "img");
	if (image.type === "video") {
		media.src = image.src;
		media.loop = true;
		media.muted = true;
		media.playsInline = true;
		if (image.autoplay) {
			media.autoplay = true;
			media.controls = false;
			media.play().catch(() => {});
		} else {
			media.controls = true;
		}
		if (image.poster) media.poster = image.poster;
	} else {
		media.src = image.src;
		media.alt = project.title;
		media.loading = index === 0 ? "eager" : "lazy";
		media.decoding = "async";
		if (index === 0) media.fetchPriority = "high";

		if (project.lightbox) {
			figure.classList.add("project-media-zoomable");
			figure.addEventListener("click", () => {
				lightboxImg.src = image.src;
				lightboxImg.alt = project.title;
				lightboxOverlay.classList.add("is-open");
			});
		}
	}
	media.width = image.imgWidth;
	media.height = image.imgHeight;
	media.style.aspectRatio = `${image.imgWidth} / ${image.imgHeight}`;
	figure.appendChild(media);

	if (image.overlay) {
		const overlay = document.createElement("div");
		overlay.className = "project-media-overlay";
		[project.title.toLowerCase(), project.focus.toLowerCase(), project.year].forEach((t) => {
			const span = document.createElement("span");
			span.textContent = t;
			overlay.appendChild(span);
		});
		figure.appendChild(overlay);
	}

	mediaGrid.appendChild(figure);
});

quoteBox = document.createElement("div");
quoteBox.className = "project-quote";
const activeLang = localStorage.getItem("lang") || "fr";
quoteBox.textContent = (activeLang === "en" && project.en?.quote) ? project.en.quote : project.quote;
mediaGrid.appendChild(quoteBox);

// ───────────────── Navigation clavier ─────────────────
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") {
		if (lightboxOverlay && lightboxOverlay.classList.contains("is-open")) {
			lightboxOverlay.classList.remove("is-open");
			return;
		}
		window.location.href = homeHref;
	} else if (event.key === "ArrowLeft") {
		if (lightboxOverlay && lightboxOverlay.classList.contains("is-open")) return;
		window.location.href = getProjectHref(prevProject.slug);
	} else if (event.key === "ArrowRight") {
		if (lightboxOverlay && lightboxOverlay.classList.contains("is-open")) return;
		window.location.href = getProjectHref(nextProject.slug);
	}
});

// ───────────────── Curseur personnalisé (GPU + Framer-style smoothing) ─────────────────
const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

if (!isCoarsePointer) {
	document.body.classList.add("custom-cursor-active");

	const cursor = document.getElementById("custom-cursor");
	const CURSOR_HALF = 15;
	const SMOOTH_SPEED = 22;
	const hoverTargets = "a, button, .project-media";
	let mouseX = 0;
	let mouseY = 0;
	let cursorX = 0;
	let cursorY = 0;
	let hasInitialized = false;
	let lastTime = 0;
	let animationFrame = null;

	window.addEventListener(
		"pointermove",
		(event) => {
			mouseX = event.clientX;
			mouseY = event.clientY;

			if (!hasInitialized) {
				cursorX = mouseX;
				cursorY = mouseY;
				hasInitialized = true;
				cursor.style.transform = `translate3d(${cursorX - CURSOR_HALF}px, ${cursorY - CURSOR_HALF}px, 0)`;
			}

			cursor.classList.add("visible");
			cursor.classList.toggle("is-hover", !!event.target?.closest(hoverTargets));

			if (animationFrame === null) {
				lastTime = performance.now();
				animationFrame = requestAnimationFrame(animateCursor);
			}
		},
		{ passive: true }
	);

	document.addEventListener("mouseleave", () => cursor.classList.remove("visible"));

	function animateCursor(now) {
		const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
		lastTime = now;

		const alpha = 1 - Math.exp(-SMOOTH_SPEED * dt);
		cursorX += (mouseX - cursorX) * alpha;
		cursorY += (mouseY - cursorY) * alpha;

		cursor.style.transform = `translate3d(${cursorX - CURSOR_HALF}px, ${cursorY - CURSOR_HALF}px, 0)`;

		const isMoving = Math.abs(mouseX - cursorX) > 0.05 || Math.abs(mouseY - cursorY) > 0.05;
		animationFrame = isMoving ? requestAnimationFrame(animateCursor) : null;
	}
}

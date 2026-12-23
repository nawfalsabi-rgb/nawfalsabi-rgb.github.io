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

const titleEl = document.getElementById("project-title");
const subtitleEl = document.getElementById("project-subtitle");
const descriptionEl = document.getElementById("project-description");
const metaEl = document.getElementById("project-meta");
const footerPromptEl = document.querySelector(".project-footer p");
const overlayFocusEls = [];
let quoteBox = null;

function getSavedLang() {
	try {
		return localStorage.getItem("lang") === "en" ? "en" : "fr";
	} catch {
		return "fr";
	}
}

function setSavedLang(lang) {
	try {
		localStorage.setItem("lang", lang);
	} catch {
		// localStorage indisponible
	}
}

function renderProjectCopy(lang) {
	const activeLang = lang === "en" ? "en" : "fr";
	const isEn = activeLang === "en";
	const t = isEn && project.en ? project.en : project;
	setSavedLang(activeLang);
	document.documentElement.lang = activeLang;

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

	const focusText = (t.focus || project.focus).toLowerCase();
	overlayFocusEls.forEach((span) => {
		span.textContent = focusText;
	});

	if (quoteBox) {
		quoteBox.textContent = t.quote || project.quote;
	}

	if (footerPromptEl) {
		footerPromptEl.textContent = isEn
			? "Have an idea in mind? Drop me a line!"
			: "Une idée en tête ? Écrivez-moi !";
	}

	document.querySelectorAll(".lang-toggle [data-lang]").forEach((el) => {
		el.classList.toggle("is-active", el.dataset.lang === activeLang);
	});
}

const mediaGrid = document.getElementById("project-media-grid");
const lightboxImages = project.images.filter((img) => img.type !== "video");
let currentLightboxIndex = -1;

const lightboxOverlay = document.createElement("div");
lightboxOverlay.className = "lightbox-overlay";
lightboxOverlay.innerHTML = `<button type="button" class="lightbox-close">Close [Esc]</button><img class="lightbox-img" alt="" />`;
document.body.appendChild(lightboxOverlay);
const lightboxImg = lightboxOverlay.querySelector(".lightbox-img");

function openLightbox(src, alt) {
	currentLightboxIndex = lightboxImages.findIndex((item) => item.src === src);
	lightboxImg.src = src;
	lightboxImg.alt = alt;
	lightboxOverlay.classList.add("is-open");
	document.body.style.overflow = "hidden";
}

function closeLightbox() {
	lightboxOverlay.classList.remove("is-open");
	document.body.style.overflow = "";
}

function stepLightbox(delta) {
	if (lightboxImages.length <= 1) return;
	currentLightboxIndex = (currentLightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
	const item = lightboxImages[currentLightboxIndex];
	lightboxImg.src = item.src;
	lightboxImg.alt = project.title;
}

lightboxOverlay.addEventListener("click", () => {
	closeLightbox();
});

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

		figure.classList.add("project-media-zoomable");
		figure.addEventListener("click", () => {
			openLightbox(image.src, project.title);
		});
	}
	media.width = image.imgWidth;
	media.height = image.imgHeight;
	media.style.aspectRatio = `${image.imgWidth} / ${image.imgHeight}`;
	figure.appendChild(media);

	if (image.overlay) {
		const overlay = document.createElement("div");
		overlay.className = "project-media-overlay";
		const titleSpan = document.createElement("span");
		titleSpan.textContent = project.title.toLowerCase();
		const focusSpan = document.createElement("span");
		focusSpan.textContent = project.focus.toLowerCase();
		overlayFocusEls.push(focusSpan);
		const yearSpan = document.createElement("span");
		yearSpan.textContent = project.year;
		overlay.appendChild(titleSpan);
		overlay.appendChild(focusSpan);
		overlay.appendChild(yearSpan);
		figure.appendChild(overlay);
	}

	mediaGrid.appendChild(figure);
});

quoteBox = document.createElement("div");
quoteBox.className = "project-quote";
mediaGrid.appendChild(quoteBox);

renderProjectCopy(getSavedLang());

document.querySelectorAll(".lang-toggle").forEach((btn) => {
	btn.addEventListener("click", () => {
		const nextLang = getSavedLang() === "en" ? "fr" : "en";
		renderProjectCopy(nextLang);
	});
});

// ───────────────── Navigation clavier ─────────────────
document.addEventListener("keydown", (event) => {
	const isLightboxOpen = lightboxOverlay.classList.contains("is-open");
	if (event.key === "Escape") {
		if (isLightboxOpen) {
			closeLightbox();
			return;
		}
		window.location.href = homeHref;
	} else if (event.key === "ArrowLeft") {
		if (isLightboxOpen) {
			stepLightbox(-1);
			return;
		}
		window.location.href = getProjectHref(prevProject.slug);
	} else if (event.key === "ArrowRight") {
		if (isLightboxOpen) {
			stepLightbox(1);
			return;
		}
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

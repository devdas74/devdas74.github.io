(() => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".primary-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      nav.classList.toggle("is-open", !isOpen);
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        toggle.focus();
      }
    });
  }

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  const releaseCardTitle = document.querySelector("[data-livestagix-release-title]");
  const releaseCardSummary = document.querySelector("[data-livestagix-release-summary]");
  const releaseCardDate = document.querySelector("[data-livestagix-release-date]");
  const releaseCardLink = document.querySelector("[data-livestagix-release-link]");
  const projectRelease = document.querySelector("[data-livestagix-release]");

  const loadLiveStagixRelease = async () => {
    try {
      const response = await fetch("https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Release feed unavailable");
      const release = await response.json();
      const releaseUrl = new URL(release.html_url);
      if (
        typeof release.name !== "string" ||
        typeof release.tag_name !== "string" ||
        typeof release.published_at !== "string" ||
        releaseUrl.origin !== "https://github.com" ||
        !releaseUrl.pathname.startsWith("/LiveStagix/LiveWP-Releases/releases/tag/")
      ) throw new Error("Invalid release metadata");

      const date = new Date(release.published_at);
      if (Number.isNaN(date.getTime())) throw new Error("Invalid release date");
      const formattedDate = new Intl.DateTimeFormat(undefined, {
        day: "numeric", month: "short", year: "numeric",
      }).format(date);

      if (releaseCardTitle) releaseCardTitle.textContent = release.name;
      if (releaseCardSummary) releaseCardSummary.textContent = "Official Stable release " + release.tag_name + ". Open the release page for assets and verified release notes.";
      if (releaseCardDate) {
        releaseCardDate.dateTime = date.toISOString();
        releaseCardDate.textContent = formattedDate;
      }
      if (releaseCardLink) releaseCardLink.href = releaseUrl.href;
      if (projectRelease) {
        projectRelease.replaceChildren("Latest stable release: ");
        const link = document.createElement("a");
        link.href = releaseUrl.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = release.tag_name + " · " + formattedDate;
        projectRelease.append(link);
      }
    } catch {
      if (releaseCardDate) releaseCardDate.textContent = "Release feed unavailable";
      if (projectRelease) projectRelease.textContent = "Latest stable release: see official release channel";
    }
  };

  if (releaseCardTitle || projectRelease) loadLiveStagixRelease();

})();
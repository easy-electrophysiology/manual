(function () {
  "use strict";

  const hostedSiteRoot = "/manual/";
  const buildVersion = document.currentScript.dataset.version;
  const fallbackVersions = [{ version: buildVersion, label: buildVersion }];

  function siteRoot() {
    if (window.location.hostname.endsWith("github.io")) return hostedSiteRoot;
    const archiveIndex = window.location.pathname.indexOf("/versions/");
    return archiveIndex >= 0
      ? window.location.pathname.slice(0, archiveIndex + 1)
      : new URL("./", window.location.href).pathname;
  }

  function currentVersion(versions) {
    const match = window.location.pathname.match(/\/versions\/([^/]+)\//);
    return match ? decodeURIComponent(match[1]) : buildVersion;
  }

  function addLink(menu, label, href, isCurrent) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "dropdown-item";
    link.textContent = label;
    link.href = href;
    if (isCurrent) {
      link.setAttribute("aria-current", "page");
    }
    item.appendChild(link);
    menu.appendChild(item);
  }

  function buildSelector(versions, placement) {
    const selected = currentVersion(versions);
    const item = document.createElement("div");
    item.className = `dropdown manual-version-menu manual-version-${placement}`;

    const toggle = document.createElement("a");
    toggle.className = "btn dropdown-toggle manual-version-toggle";
    toggle.href = "#";
    toggle.setAttribute("role", "button");
    toggle.setAttribute("data-bs-toggle", "dropdown");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", `Manual version ${selected}`);
    toggle.textContent = `v${selected}`;

    const menu = document.createElement("ul");
    menu.className = "dropdown-menu";
    versions.forEach((entry) => {
      addLink(
        menu,
        `v${entry.label}`,
        entry.version === selected
          ? window.location.href
          : entry.version === versions[0].version
            ? siteRoot()
            : `${siteRoot()}versions/${encodeURIComponent(entry.version)}/`,
        entry.version === selected
      );
    });

    item.append(toggle, menu);
    return item;
  }

  function addSelectors(versions) {
    if (versions.length === 0) {
      return;
    }

    const controls = document.querySelector("#quarto-header .quarto-secondary-nav .container-fluid");
    const searchButton = controls?.querySelector(".quarto-search-button");
    if (controls) {
      controls.insertBefore(buildSelector(versions, "header"), searchButton || null);
    }

    const sidebarSearch = document.querySelector("#quarto-sidebar .sidebar-search");
    if (sidebarSearch?.parentElement) {
      sidebarSearch.parentElement.appendChild(buildSelector(versions, "sidebar"));
    }
  }

  document.addEventListener("DOMContentLoaded", async function () {
    let versions = fallbackVersions;
    try {
      const response = await fetch(`${siteRoot()}versions.json`, { cache: "no-store" });
      if (response.ok) {
        versions = await response.json();
      }
    } catch (_) {
      // Local file previews cannot fetch JSON; use the embedded current version.
    }
    addSelectors(versions);
  });
})();

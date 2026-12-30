// The carrier grid on docs/carriers.md: filtering, and the detail dialog that
// replaced the old capability comparison page.
//
// Wired through document$ (not DOMContentLoaded) because navigation.instant
// swaps page content via history.pushState — a plain load listener would only
// ever fire once, and every SPA navigation back into this page would land on a
// dead grid.
document$.subscribe(() => {
  const dataEl = document.getElementById("carriers-data");
  const grid = document.getElementById("carriers-grid");
  const select = document.getElementById("carrier-country-filter");
  if (!dataEl || !grid || !select) return;

  const search = document.getElementById("carrier-search");
  const data = JSON.parse(dataEl.textContent);
  const bySlug = new Map(data.carriers.map((c) => [c.slug, c]));
  const countEl = document.getElementById("carrier-count");
  const emptyEl = document.getElementById("carriers-empty");
  const cards = Array.from(grid.querySelectorAll(".carrier-card"));
  const chips = Array.from(document.querySelectorAll(".carrier-chip"));
  const total = cards.length;
  const flag = (code) =>
    String.fromCodePoint(...Array.from(code.toUpperCase(), (ch) => 127397 + ch.charCodeAt(0)));

  // A tile shows only its first few flags, so the country being filtered on
  // could be hidden behind the "+13": put that one first.
  cards.forEach((card) => {
    if (card.querySelector(".carrier-more")) {
      const flags = card.querySelector(".carrier-flags");
      card.flags = { el: flags, initial: flags.textContent, shown: flags.textContent.split(" ").length };
    }
  });

  // ---------------------------------------------------------------- filters

  const activeKinds = new Set();

  function apply() {
    const country = select.value;
    // generate.py folds the haystack to lower case and appends an
    // accent-stripped copy, so "cesk" matches Česká pošta.
    const query = search ? search.value.trim().toLowerCase() : "";
    let shown = 0;

    cards.forEach((card) => {
      const countries = card.dataset.countries ? card.dataset.countries.split(" ") : [];
      const kinds = card.dataset.kinds.split(" ");
      // No countries listed means cross-border/global — always relevant,
      // regardless of which country is selected.
      const inCountry = !country || countries.length === 0 || countries.includes(country);
      const inKind = activeKinds.size === 0 || kinds.some((k) => activeKinds.has(k));
      const inQuery = !query || (card.dataset.search || "").includes(query);
      const visible = inCountry && inKind && inQuery;
      card.hidden = !visible;
      if (visible) shown += 1;
      if (card.flags) {
        card.flags.el.textContent =
          country && inCountry
            ? [country, ...countries.filter((code) => code !== country)]
                .slice(0, card.flags.shown)
                .map(flag)
                .join(" ")
            : card.flags.initial;
      }
    });
    // Carriers of the chosen country before the cross-border ones, which match
    // every country. Moved in the DOM, so tab order follows what is on screen.
    const crossBorder = (card) => (country && !card.dataset.countries ? 1 : 0);
    grid.append(...[...cards].sort((a, b) => crossBorder(a) - crossBorder(b)));

    const filtered = Boolean(country) || activeKinds.size > 0 || Boolean(query);
    countEl.innerHTML = filtered
      ? `<strong>${shown} of ${total} carriers</strong>${
          country ? " — cross-border carriers are listed last." : ""
        }`
      : `<strong>${total} carriers</strong> and counting.`;
    emptyEl.hidden = shown > 0;
  }

  select.addEventListener("change", apply);
  if (search) search.addEventListener("input", apply);

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const kind = chip.dataset.kind;
      if (activeKinds.has(kind)) activeKinds.delete(kind);
      else activeKinds.add(kind);
      chip.setAttribute("aria-pressed", String(activeKinds.has(kind)));
      apply();
    });
  });

  // ----------------------------------------------------------------- dialog

  // Built once and reused: 60+ carriers means 60+ dialogs in the DOM
  // otherwise, and only one can ever be open.
  //
  // It lives inside .md-typeset, not on <body>: Material scopes its entire
  // typography — buttons, tables, headings — to that class, and a dialog
  // parented to <body> renders as unstyled browser defaults. showModal()
  // promotes it to the top layer either way, so nesting costs it nothing.
  const dialog = document.createElement("dialog");
  dialog.className = "carrier-dialog";
  dialog.tabIndex = -1;
  dialog.setAttribute("aria-labelledby", "carrier-dialog-title");
  (document.querySelector(".md-content__inner") || document.body).appendChild(dialog);

  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  const esc = (value) => String(value).replace(/[&<>"]/g, (ch) => escapes[ch]);
  function coverage(carrier) {
    const region = `<span class="carrier-region">${esc(carrier.region)}</span>`;
    if (carrier.countries.length === 0) {
      return /^worldwide/i.test(carrier.region) ? `🌍 ${esc(carrier.region)}` : `🌍 Worldwide${region}`;
    }
    const names = carrier.countries
      .map((code) => ({ code, name: data.countries[code] }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ code, name }) => `<li><span class="carrier-flags">${flag(code)}</span> ${esc(name)}</li>`)
      .join("");
    // The list replaces the authored sentence, except for what follows its
    // dash: that is where it says something the flags cannot.
    const extra = carrier.region.split(" — ")[1];
    const note = extra
      ? `<span class="carrier-region">${esc(extra.charAt(0).toUpperCase() + extra.slice(1))}</span>`
      : "";
    return `<ul class="carrier-countries">${names}</ul>${note}`;
  }

  // One entry per method. A carrier with an account per country used to repeat
  // "Denmark (account) / Account login" for each of them.
  function connections(carrier) {
    const byKind = new Map();
    carrier.connections.forEach((conn) => {
      if (!byKind.has(conn.kind)) byKind.set(conn.kind, []);
      byKind.get(conn.kind).push(conn);
    });
    return Array.from(byKind.values(), (group) => {
      const parts = group.map((conn) => {
        // On its own a variant only repeats the label ("Account").
        const variant = group.length > 1 ? conn.variant.replace(" (account)", "") : "";
        return [variant, conn.input].filter(Boolean).join(": ");
      });
      const text = parts.filter(Boolean).join(", ");
      const detail = text
        ? `<span class="carrier-input">${esc(text.charAt(0).toUpperCase() + text.slice(1))}</span>`
        : "";
      const { kind, label } = group[0];
      return `<li><span class="carrier-pill carrier-pill--${kind}">${esc(label)}</span>${detail}</li>`;
    }).join("");
  }

  // Every carrier tracks what is coming to you, so only the extra is news.
  function outgoing(carrier) {
    if (carrier.directions.startsWith("incoming+outgoing")) return "Also tracks parcels you send.";
    const withAccount = carrier.directions.match(/incoming\+outgoing (with .+)$/);
    return withAccount ? `Also tracks parcels you send, ${withAccount[1]}.` : "";
  }

  function capabilities(carrier) {
    if (!carrier.capabilities) {
      return (
        '<p class="carrier-note">This carrier has not declared its capabilities yet. ' +
        "Its own repo publishes them as it migrates — until then, expect the optional " +
        "fields to vary.</p>"
      );
    }
    const perBackend = carrier.capabilities.length > 1;
    const head = data.capabilityLabels
      .map(([, label, field]) => `<th scope="col"><abbr title="${esc(field)}">${esc(label)}</abbr></th>`)
      .join("");
    const rows = carrier.capabilities
      .map((entry) => {
        // data-label carries the column header down to the narrow layout,
        // where the table restacks into one labelled row per field and the
        // thead is gone.
        const cells = data.capabilityLabels
          .map(([key, label]) => {
            if (entry.fields.includes(key)) {
              return `<td class="is-yes" data-label="${esc(label)}"><span aria-hidden="true">●</span><span class="sr-only">Yes</span></td>`;
            }
            if ((entry.pending || []).includes(key)) {
              return `<td class="is-pending" data-label="${esc(label)}"><span aria-hidden="true">?</span><span class="sr-only">Not confirmed yet</span></td>`;
            }
            return `<td class="is-no" data-label="${esc(label)}"><span aria-hidden="true">–</span><span class="sr-only">Not available</span></td>`;
          })
          .join("");
        const label = perBackend ? `<th scope="row">${esc(entry.variant)}</th>` : "";
        return `<tr>${label}${cells}</tr>`;
      })
      .join("");
    const corner = perBackend ? '<th scope="col">Connection</th>' : "";
    const note = perBackend
      ? '<p class="carrier-note">What you get depends on the country, or on how you connect.</p>'
      : "";
    // The dash was spelled out in the prose above and the dot was not, which
    // left the marker that means "yes" as the unexplained one.
    const hasPending = carrier.capabilities.some((entry) => (entry.pending || []).length);
    const legend =
      '<p class="carrier-caps-legend">' +
      '<span><span class="is-yes" aria-hidden="true">●</span> Yes</span>' +
      (hasPending
        ? '<span><span class="is-pending" aria-hidden="true">?</span> Not confirmed on a real parcel yet</span>'
        : "") +
      '<span><span class="is-no" aria-hidden="true">–</span> Not available from this carrier</span>' +
      "</p>";
    return `<div class="carrier-table"><table class="carrier-caps"><thead><tr>${corner}${head}</tr></thead><tbody>${rows}</tbody></table></div>${legend}${note}`;
  }

  function render(carrier) {
    const beta = carrier.experimental
      ? '<span class="carrier-beta carrier-beta--experimental">Experimental</span>'
      : carrier.early
        ? '<span class="carrier-beta">Beta</span>'
        : "";
    const release = carrier.experimental
      ? "A trial for testing only: it may still be renamed, restructured or withdrawn, and updates may change its entities."
      : carrier.early
        ? "It works, but its status mapping was inferred rather than seen on a real parcel."
        : "";
    const sending = outgoing(carrier);

    dialog.innerHTML = `
      <button type="button" class="carrier-dialog__close" aria-label="Close">&times;</button>
      <div class="carrier-dialog__head">
        <span class="carrier-plate">${
          carrier.icon
            ? `<img src="/assets/icons/${esc(carrier.icon)}" alt="">`
            : `<span class="carrier-initial">${esc(carrier.name.charAt(0))}</span>`
        }</span>
        <div class="carrier-dialog__title">
          <h2 id="carrier-dialog-title">${esc(carrier.name)} ${beta}</h2>
          <p>${esc(carrier.blurb)}</p>
          ${release ? `<p class="carrier-dialog__hint">${esc(release)}</p>` : ""}
          <div class="carrier-dialog__links">
            ${
              carrier.hacs_url
                ? `<a class="carrier-repo md-button md-button--primary" href="${esc(carrier.hacs_url)}"
               data-umami-event="carrier-click:${esc(carrier.repo)}">Install</a>`
                : `<a class="carrier-repo md-button md-button--primary" href="/install/#1-add-the-carriers-you-use">How to add</a>`
            }
            <a class="carrier-repo md-button" href="${esc(carrier.url)}"
               data-umami-event="carrier-click:${esc(carrier.repo)}">View on GitHub</a>
          </div>
          ${
            carrier.hacs_url
              ? ""
              : `<p class="carrier-dialog__hint">Not in the Marketplace's default list yet, so you add
               its GitHub address there once yourself.</p>`
          }
        </div>
      </div>
      <dl class="carrier-facts">
        <div>
          <dt>Connect with</dt>
          <dd><ul class="carrier-connections">${connections(carrier)}</ul></dd>
        </div>
        <div>
          <dt>Delivers in</dt>
          <dd>${coverage(carrier)}</dd>
        </div>
      </dl>
      ${sending ? `<p class="carrier-sending">${esc(sending)}</p>` : ""}
      <details class="carriers-legend carrier-capabilities">
        <summary>Which parcel details you get</summary>
        ${capabilities(carrier)}
        <p class="carrier-note">The names match the
          <a href="../contract/#the-parcel-shape">parcel fields</a> in Home Assistant.</p>
      </details>
    `;
    dialog.querySelector(".carrier-dialog__close").addEventListener("click", () => dialog.close());
  }

  function open(slug) {
    const carrier = bySlug.get(slug);
    if (!carrier) return;
    render(carrier);
    dialog.showModal();
    dialog.scrollTop = 0;
    // showModal() otherwise autofocuses the first focusable child, which is
    // the GitHub button — it opens looking pressed, and a screen reader
    // starts halfway down. Focusing the dialog starts at the carrier's name.
    dialog.focus();
    if (history.replaceState) history.replaceState(null, "", `#${slug}`);
  }

  grid.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    const card = event.target.closest(".carrier-card");
    if (card) open(card.dataset.slug);
  });

  // A click on the dialog element itself (not on its contents) is a click on
  // the backdrop, which should dismiss it the way Escape does.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Drop the fragment again so a reload, or a copied URL after browsing
  // around, does not reopen a carrier the reader already closed.
  dialog.addEventListener("close", () => {
    if (location.hash && history.replaceState) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  });

  // /carriers/#gls opens GLS straight away — that is what the links that used
  // to point at the capability comparison resolve to now.
  if (location.hash) open(decodeURIComponent(location.hash.slice(1)));

  apply();
});

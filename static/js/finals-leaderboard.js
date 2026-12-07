(() => {
  "use strict";
  let data = null, loading = false, error = "";
  const escape = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[char]);
  const notify = () => window.dispatchEvent(new Event("rsc:finals-leaderboard"));

  async function load() {
    if (loading) return;
    loading = true;
    error = "";
    try {
      const response = await fetch("static/finals-leaderboard.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Final results are not available.");
      const value = await response.json();
      if (value.schema !== 1 || value.stage !== "final_real_robot" || value.tables?.length !== 11 ||
          value.tables.some(table => table.rows?.length !== value.team_count)) {
        throw new Error("The final results snapshot is incomplete.");
      }
      data = value;
    } catch (failure) {
      error = failure.message || "Could not load final results.";
    } finally {
      loading = false;
      notify();
    }
  }

  function render(view, renderTable) {
    if (!data && !loading && !error) void load();
    const heading = `<section class="page-hero shell leaderboard-hero"><span class="eyebrow">Final real-robot evaluation</span><h1>Final leaderboard.</h1><p class="lead narrow">Score = 75 × success rate; both efficiency components are zero. Ten tasks, 20 trials per task. <a href="#/leaderboard/preliminary">View the preliminary simulation leaderboard</a>.</p></section>`;
    if (loading) return `${heading}<section class="section shell"><p role="status">Loading final results...</p></section>`;
    if (error) return `${heading}<section class="section shell"><p role="alert">${escape(error)}</p><button type="button" class="button button-secondary" data-finals-leaderboard-refresh>Retry</button></section>`;
    const tables = [...data.tables];
    if (view && view !== "overall") {
      const index = tables.findIndex(table => table.id === view);
      if (index > 0) tables.unshift(tables.splice(index, 1)[0]);
    }
    return `${heading}<div class="leaderboard-stack preliminary-leaderboard">${tables.map(table => renderTable(table.rows.map(row => ({
      ...row, username_display: row.team_name, rank_badge: "", result_url: "", protocol_url: "", evaluation_id: "",
      completion_text: `${row.completed}/${row.total_slots}`,
      result_note: row.adjudicated_zero ? `${row.adjudicated_zero} adjudicated zero` : "—",
    })), { id: table.id, label: table.label, teamFirst: true, finals: true })).join("")}</div>`;
  }

  function init(view) {
    window.ROBO_SYN_PRELIMINARY.init(view || "overall");
    document.querySelector("[data-finals-leaderboard-refresh]")?.addEventListener("click", () => void load());
  }
  window.ROBO_SYN_FINAL_LEADERBOARD = { render, init };
})();

let ALL_VIDEOS = [];
let activeFilter = "ALL";
let searchQuery = "";

async function initGallery() {
  try {
    const res = await fetch("videos.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Không tải được videos.json");
    const data = await res.json();
    ALL_VIDEOS = (data.videos || []).filter(v => v.publication_approved === true);
    renderStats();
    renderGrid();
  } catch (err) {
    document.getElementById("videoGrid").innerHTML =
      `<p style="color:#fca5a5;">Lỗi tải danh sách video: ${err.message}</p>`;
  }
}

function renderStats() {
  const total = ALL_VIDEOS.length;
  const passed = ALL_VIDEOS.filter(v => v.qc_status === "QC_PASSED").length;
  const failed = ALL_VIDEOS.filter(v => v.qc_status === "QC_FAILED").length;
  document.getElementById("statsBar").innerHTML = `
    <span class="stat-pill">Công khai: <strong>${total}</strong></span>
    <span class="stat-pill">QC_PASSED: <strong>${passed}</strong></span>
    <span class="stat-pill">QC_FAILED: <strong>${failed}</strong></span>
  `;
}

function setFilter(status, btn) {
  activeFilter = status;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderGrid();
}

function onSearch(val) {
  searchQuery = (val || "").trim().toLowerCase();
  renderGrid();
}

function renderGrid() {
  const grid = document.getElementById("videoGrid");
  const filtered = ALL_VIDEOS.filter(v => {
    const matchFilter = activeFilter === "ALL" || v.qc_status === activeFilter;
    const matchSearch = !searchQuery
      || v.scene_id.toLowerCase().includes(searchQuery)
      || (v.title || "").toLowerCase().includes(searchQuery);
    return matchFilter && matchSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = `<p style="color:#b8aa99;">Không tìm thấy cảnh nào phù hợp.</p>`;
    return;
  }

  grid.innerHTML = filtered.map(v => `
    <article class="card">
      <div class="thumb-wrap" onclick="openPlayer('${v.scene_id}')">
        <img src="${v.thumbnail}" alt="${v.scene_id}" loading="lazy">
        <div class="play-badge">▶</div>
      </div>
      <div class="card-body">
        <div class="card-top">
          <span class="scene-code">${v.scene_id}</span>
          <span class="badge ${v.qc_status}">${v.qc_status}</span>
        </div>
        <h3 class="card-title">${escapeHtml(v.title)}</h3>
        <div class="meta-line">${v.resolution} · ${v.duration_sec}s · ${v.size_mb} MB · QC: ${v.qc_score ?? '-'}/100</div>
        <div class="approval-note">Xuất bản: <strong>Đã chọn công khai</strong></div>
        <div class="card-actions">
          <button class="btn btn-play" onclick="openPlayer('${v.scene_id}')">Xem video</button>
          <a class="btn btn-dl" href="${v.download_url}" target="_blank" rel="noopener">Tải xuống</a>
        </div>
      </div>
    </article>
  `).join("");
}

function openPlayer(sceneId) {
  const v = ALL_VIDEOS.find(x => x.scene_id === sceneId);
  if (!v) return;
  document.getElementById("modalTitle").textContent = `${v.scene_id} — ${v.title}`;
  document.getElementById("modalFrame").src = v.preview_url;
  const errText = (v.qc_errors && v.qc_errors.length) ? `Ghi chú QC: ${v.qc_errors.join("; ")}` : "Đạt kiểm tra kỹ thuật";
  document.getElementById("modalMeta").innerHTML = `
    <div>
      <span class="badge ${v.qc_status}">${v.qc_status}</span>
      <strong>${v.resolution} · ${v.duration_sec}s · ${v.size_mb} MB</strong><br>
      <span style="color:#b8aa99;">${escapeHtml(errText)}</span>
    </div>
    <a class="btn btn-dl" style="flex:0 0 auto; padding:8px 16px;" href="${v.download_url}" target="_blank" rel="noopener">Tải video MP4</a>
  `;
  document.getElementById("videoModal").classList.add("open");
}

function closePlayer() {
  document.getElementById("modalFrame").src = "";
  document.getElementById("videoModal").classList.remove("open");
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closePlayer();
});

initGallery();

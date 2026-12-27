import { useCallback, useEffect, useState } from "react";
import {
  adminAddCaseRemark,
  adminCreateResource,
  adminDeleteResource,
  adminGetAuditLogs,
  adminGetCase,
  adminListCases,
  adminListResources,
  adminUpdateCaseStatus,
  adminUpdateResource,
  downloadCaseEvidenceBlob,
  getAdminStats,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import { STATUS_BADGE } from "./MyCases";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "cases", label: "Cases" },
  { id: "resources", label: "Support Resources" },
  { id: "audit", label: "Audit Log" },
];

const RESOURCE_CATEGORIES = [
  "emergency",
  "labour_office",
  "legal_aid",
  "women_support",
  "child_protection",
  "government_scheme",
  "migrant_support",
  "verified_ngo",
];

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [newStatus, setNewStatus] = useState("under_review");
  const [remark, setRemark] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const [resources, setResources] = useState([]);
  const [resForm, setResForm] = useState({
    name: "",
    category: "verified_ngo",
    coverage: "city",
    state: "",
    district: "",
    city: "",
    locality: "",
    address: "",
    contact_phone: "",
    opening_hours: "",
    description: "",
    official_source_url: "",
    source_name: "",
    verification_status: "pending",
    verification_note: "",
    is_verified: false,
    last_verified_date: "",
    latitude: "",
    longitude: "",
    coordinate_source: "",
    is_active: true,
  });
  const [editingResId, setEditingResId] = useState(null);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [st, cs, rs, lg] = await Promise.all([
        getAdminStats(),
        adminListCases(statusFilter ? { status: statusFilter } : {}),
        adminListResources(),
        adminGetAuditLogs({ limit: 100 }),
      ]);
      setStats(st);
      setCases(cs);
      setResources(rs);
      setLogs(lg);
    } catch (e) {
      setError(getErrorMessage(e, "Admin access denied or failed to load data."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCase = async (caseId) => {
    setError("");
    try {
      const detail = await adminGetCase(caseId);
      setSelectedCase(detail);
      setNewStatus(detail.status === "submitted" ? "under_review" : detail.status === "under_review" ? "resolved" : "under_review");
    } catch (e) {
      setError(getErrorMessage(e, "Could not load case."));
    }
  };

  const handleStatusChange = async () => {
    if (!selectedCase) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const updated = await adminUpdateCaseStatus(selectedCase.id, { status: newStatus, remark: remark.trim() || undefined });
      setSelectedCase(updated);
      setRemark("");
      setSuccess(`Updated ${updated.case_code} to ${newStatus.replace("_", " ")}.`);
      loadAll();
    } catch (e) {
      setError(getErrorMessage(e, "Status update failed."));
    } finally {
      setBusy(false);
    }
  };

  const handleAddRemark = async () => {
    if (!selectedCase || !remark.trim()) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await adminAddCaseRemark(selectedCase.id, { message: remark.trim(), is_internal: isInternal });
      setRemark("");
      setSuccess(isInternal ? "Internal remark saved." : "Remark added to case timeline.");
      openCase(selectedCase.id);
      loadAll();
    } catch (e) {
      setError(getErrorMessage(e, "Could not add remark."));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveResource = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    const payload = {
      ...resForm,
      state: resForm.state.trim() || null,
      district: resForm.district.trim() || null,
      city: resForm.city.trim() || null,
      locality: resForm.locality.trim() || null,
      address: resForm.address.trim() || null,
      contact_phone: resForm.contact_phone.trim() || null,
      opening_hours: resForm.opening_hours.trim() || null,
      source_name: resForm.source_name.trim() || null,
      verification_status: resForm.is_verified ? "verified" : resForm.verification_status,
      verification_note: resForm.verification_note.trim() || null,
      last_verified_date: resForm.last_verified_date || null,
      latitude: resForm.latitude === "" ? null : Number(resForm.latitude),
      longitude: resForm.longitude === "" ? null : Number(resForm.longitude),
      coordinate_source: resForm.coordinate_source || null,
    };
    try {
      if (editingResId) {
        await adminUpdateResource(editingResId, payload);
        setSuccess("Support resource updated.");
      } else {
        await adminCreateResource(payload);
        setSuccess("Support resource created.");
      }
      setEditingResId(null);
      setResForm({
        name: "", category: "verified_ngo", coverage: "city", state: "", district: "", city: "",
        locality: "", address: "", contact_phone: "", opening_hours: "", description: "",
        official_source_url: "", source_name: "", verification_status: "pending",
        verification_note: "", is_verified: false, last_verified_date: "",
        latitude: "", longitude: "", coordinate_source: "", is_active: true,
      });
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save resource."));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteResource = async (id) => {
    if (!window.confirm("Deactivate this resource? Its database record will be retained.")) return;
    setBusy(true);
    try {
      await adminDeleteResource(id);
      setSuccess("Resource deactivated; its record was retained.");
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete resource."));
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadEvidence = async (ev) => {
    try {
      const blob = await downloadCaseEvidenceBlob(selectedCase.id, ev.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = ev.original_filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(getErrorMessage(e, "Download failed."));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-coral tracking-[0.2em]">AUTHORIZED ADMIN</p>
          <h1 className="text-3xl font-extrabold text-offwhite mt-1">Admin Dashboard</h1>
          <p className="text-white/50 text-sm mt-1">Review cases, manage verified resources, monitor stats, and audit all actions.</p>
        </div>
        <button onClick={loadAll} className="btn-secondary !px-4 !py-2 text-xs">Refresh</button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-white/5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
              tab === t.id ? "bg-sunset text-[#1a1213]" : "text-white/60 hover:text-offwhite bg-elevated"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAll} />}
      {success && <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">{success}</div>}
      {loading && <LoadingState message="Loading admin console..." />}

      {/* OVERVIEW */}
      {!loading && tab === "overview" && stats && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Cases", val: stats.total_cases },
              { label: "Submitted", val: stats.by_status?.submitted || 0 },
              { label: "Under Review", val: stats.by_status?.under_review || 0 },
              { label: "Verified Resources", val: `${stats.verified_resources}/${stats.total_resources}` },
            ].map((k) => (
              <div key={k.label} className="card p-5">
                <p className="text-xs text-white/50 uppercase tracking-wider">{k.label}</p>
                <p className="text-3xl font-extrabold text-offwhite mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-bold text-peach uppercase tracking-wider">Cases by Category</h3>
              {(stats.by_category || []).length === 0 ? (
                <p className="text-xs text-white/45">No cases recorded yet.</p>
              ) : (
                stats.by_category.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-sm">
                    <span className="text-white/80">{c.category}</span>
                    <span className="font-bold text-offwhite">{c.count}</span>
                  </div>
                ))
              )}
            </div>
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-bold text-peach uppercase tracking-wider">Cases by Pathway</h3>
              {Object.entries(stats.by_pathway || {}).length === 0 ? (
                <p className="text-xs text-white/45">No cases recorded yet.</p>
              ) : (
                Object.entries(stats.by_pathway).map(([p, count]) => (
                  <div key={p} className="flex items-center justify-between text-sm">
                    <span className="text-white/80 capitalize">{p}</span>
                    <span className="font-bold text-offwhite">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CASES */}
      {!loading && tab === "cases" && (
        <div className="grid lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 space-y-3">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field text-sm">
              <option value="">All Non-Draft Cases</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
            </select>

            {cases.length === 0 ? (
              <div className="card p-5 text-xs text-white/45">No cases match this filter.</div>
            ) : (
              cases.map((c) => (
                <button
                  key={c.id}
                  onClick={() => openCase(c.id)}
                  className={`card p-4 w-full text-left transition-colors ${selectedCase?.id === c.id ? "border-coral" : "hover:border-white/20"}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-peach">{c.case_code}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_BADGE[c.status] || STATUS_BADGE.draft}`}>
                      {c.status.replace("_", " ").toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-offwhite truncate">{c.title}</p>
                  <p className="text-[11px] text-white/45 mt-0.5">{c.category} • {c.evidence_count} file(s)</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-3">
            {!selectedCase ? (
              <div className="card p-8 text-center text-sm text-white/45">Select a case to review details, evidence, and update status.</div>
            ) : (
              <div className="card p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-peach font-bold">{selectedCase.case_code}</span>
                    <h2 className="text-xl font-extrabold text-offwhite">{selectedCase.title}</h2>
                    <p className="text-xs text-white/50">
                      Reporter: {selectedCase.user_name || "—"} ({selectedCase.user_email || "—"}) • {selectedCase.category}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${STATUS_BADGE[selectedCase.status] || STATUS_BADGE.draft}`}>
                    {selectedCase.status.replace("_", " ").toUpperCase()}
                  </span>
                </div>

                <p className="text-sm text-white/85 whitespace-pre-wrap">{selectedCase.description}</p>

                {selectedCase.evidence?.length > 0 && (
                  <div className="space-y-1.5 pt-3 border-t border-white/5">
                    <p className="text-xs font-bold text-peach">Evidence Files</p>
                    {selectedCase.evidence.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between text-xs bg-elevated rounded-lg px-3 py-2">
                        <span>{ev.original_filename} ({ev.sha256_hash.slice(0, 10)}…)</span>
                        <button onClick={() => handleDownloadEvidence(ev)} className="text-coral font-bold">Download</button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 pt-3 border-t border-white/5">
                  <p className="text-xs font-bold text-peach">Update Status / Add Remark</p>
                  <div className="flex flex-wrap gap-2">
                    <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field !py-2 text-xs flex-1">
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button onClick={handleStatusChange} disabled={busy} className="btn-primary !px-4 !py-2 text-xs">
                      Update Status
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="Write remark or case update..."
                    className="input-field text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                      <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="accent-[#F28B7B]" />
                      <span>Internal admin note (hidden from reporter)</span>
                    </label>
                    <button onClick={handleAddRemark} disabled={busy || !remark.trim()} className="btn-secondary !px-4 !py-2 text-xs disabled:opacity-40">
                      Post Remark
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/5">
                  <p className="text-xs font-bold text-peach">History</p>
                  {selectedCase.updates?.map((u) => (
                    <div key={u.id} className="text-xs border-l-2 border-coral/40 pl-3 py-0.5">
                      <span className="font-bold text-white/80">
                        {u.update_type} ({u.author_role}) {u.is_internal ? "[INTERNAL]" : ""}
                      </span>
                      <p className="text-white/65">{u.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESOURCES */}
      {!loading && tab === "resources" && (
        <div className="space-y-6">
          <form onSubmit={handleSaveResource} className="card p-6 space-y-3">
            <h3 className="text-sm font-bold text-peach uppercase tracking-wider">
              {editingResId ? "Edit Support Resource" : "Add Support Resource"}
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="Resource Name" value={resForm.name} onChange={(e) => setResForm({ ...resForm, name: e.target.value })} className="input-field text-xs" />
              <select value={resForm.category} onChange={(e) => setResForm({ ...resForm, category: e.target.value })} className="input-field text-xs">
                {RESOURCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={resForm.coverage} onChange={(e) => setResForm({ ...resForm, coverage: e.target.value })} className="input-field text-xs">
                <option value="national">National</option>
                <option value="state">State</option>
                <option value="district">District</option>
                <option value="city">City</option>
              </select>
              <input placeholder="State (optional)" value={resForm.state} onChange={(e) => setResForm({ ...resForm, state: e.target.value })} className="input-field text-xs" />
              <input placeholder="District (optional)" value={resForm.district} onChange={(e) => setResForm({ ...resForm, district: e.target.value })} className="input-field text-xs" />
              <input placeholder="City (optional)" value={resForm.city} onChange={(e) => setResForm({ ...resForm, city: e.target.value })} className="input-field text-xs" />
              <input placeholder="Locality (optional)" value={resForm.locality} onChange={(e) => setResForm({ ...resForm, locality: e.target.value })} className="input-field text-xs" />
              <input placeholder="Phone (only if source publishes it)" value={resForm.contact_phone} onChange={(e) => setResForm({ ...resForm, contact_phone: e.target.value })} className="input-field text-xs" />
              <input placeholder="Opening hours (if published)" value={resForm.opening_hours} onChange={(e) => setResForm({ ...resForm, opening_hours: e.target.value })} className="input-field text-xs" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Official source URL" value={resForm.official_source_url} onChange={(e) => setResForm({ ...resForm, official_source_url: e.target.value })} className="input-field text-xs" />
              <input placeholder="Source name / issuing authority" value={resForm.source_name} onChange={(e) => setResForm({ ...resForm, source_name: e.target.value })} className="input-field text-xs" />
            </div>
            <input placeholder="Address (only if officially published)" value={resForm.address} onChange={(e) => setResForm({ ...resForm, address: e.target.value })} className="input-field text-xs" />
            <div className="grid sm:grid-cols-4 gap-3">
              <input type="number" min="-90" max="90" step="any" placeholder="Latitude" value={resForm.latitude} onChange={(e) => setResForm({ ...resForm, latitude: e.target.value })} className="input-field text-xs" />
              <input type="number" min="-180" max="180" step="any" placeholder="Longitude" value={resForm.longitude} onChange={(e) => setResForm({ ...resForm, longitude: e.target.value })} className="input-field text-xs" />
              <select value={resForm.coordinate_source} onChange={(e) => setResForm({ ...resForm, coordinate_source: e.target.value })} className="input-field text-xs">
                <option value="">Coordinate source</option>
                <option value="official_published">Officially published</option>
                <option value="verified_address_derived">Derived from verified address</option>
              </select>
              <input type="date" required={resForm.is_verified} value={resForm.last_verified_date} onChange={(e) => setResForm({ ...resForm, last_verified_date: e.target.value })} className="input-field text-xs" />
            </div>
            <textarea required rows={2} placeholder="Short factual description" value={resForm.description} onChange={(e) => setResForm({ ...resForm, description: e.target.value })} className="input-field text-xs" />
            <textarea rows={2} placeholder="Verification note: what official page was checked and which details it supports" value={resForm.verification_note} onChange={(e) => setResForm({ ...resForm, verification_note: e.target.value })} className="input-field text-xs" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                <input type="checkbox" checked={resForm.is_verified} onChange={(e) => setResForm({ ...resForm, is_verified: e.target.checked, verification_status: e.target.checked ? "verified" : "pending" })} className="accent-[#F28B7B]" />
                <span>Verified (only after checking the cited official source)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                <input type="checkbox" checked={resForm.is_active} onChange={(e) => setResForm({ ...resForm, is_active: e.target.checked })} className="accent-[#F28B7B]" />
                <span>Listed in public directory</span>
              </label>
              <button type="submit" disabled={busy} className="btn-primary !px-5 !py-2 text-xs">
                {editingResId ? "Save Changes" : "Add Resource"}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {resources.map((r) => (
              <div key={r.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-offwhite">{r.name}</p>
                  <p className="text-xs text-white/50">
                    {r.category} • {r.is_verified && r.verification_status === "verified" ? `Verified (${r.last_verified_date || "date unset"})` : "Pending / unverified"} • {r.is_active ? "Active" : "Inactive"} • {r.official_source_url}
                  </p>
                </div>
                <div className="flex gap-3 text-xs">
                  <button
                    onClick={() => {
                      setEditingResId(r.id);
                      setResForm({
                        name: r.name, category: r.category, coverage: r.coverage,
                        state: r.state || "", district: r.district || "", city: r.city || "",
                        locality: r.locality || "", address: r.address || "",
                        contact_phone: r.contact_phone || "", opening_hours: r.opening_hours || "",
                        description: r.description, official_source_url: r.official_source_url,
                        source_name: r.source_name || "",
                        verification_status: r.verification_status || "pending",
                        verification_note: r.verification_note || "",
                        is_verified: r.is_verified && r.verification_status === "verified",
                        last_verified_date: r.last_verified_date || "",
                        latitude: r.latitude ?? "", longitude: r.longitude ?? "",
                        coordinate_source: r.coordinate_source || "", is_active: r.is_active,
                      });
                    }}
                    className="text-coral font-semibold"
                  >
                    Edit
                  </button>
                  {r.is_active ? (
                    <button onClick={() => handleDeleteResource(r.id)} className="text-sunsetred font-semibold">Deactivate</button>
                  ) : (
                    <button
                      onClick={async () => {
                        try {
                          await adminUpdateResource(r.id, { is_active: true });
                          setSuccess("Resource reactivated.");
                          loadAll();
                        } catch (err) {
                          setError(getErrorMessage(err, "Could not reactivate resource."));
                        }
                      }}
                      className="text-emerald-300 font-semibold"
                    >
                      Reactivate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUDIT LOG */}
      {!loading && tab === "audit" && (
        <div className="card p-5 space-y-2 overflow-x-auto">
          {logs.length === 0 ? (
            <p className="text-xs text-white/45">No admin actions recorded yet.</p>
          ) : (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-white/45 border-b border-white/10">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-white/5 text-white/80">
                    <td className="py-2 pr-3 whitespace-nowrap text-white/45">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="py-2 pr-3">{l.actor_email || "—"}</td>
                    <td className="py-2 pr-3 font-semibold text-peach">{l.action}</td>
                    <td className="py-2 pr-3 font-mono">{l.target_type}:{l.target_id}</td>
                    <td className="py-2 text-white/55">{JSON.stringify(l.details || {})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  addSosContact,
  createSosAlert,
  deleteSosContact,
  getOfflineHelpPack,
  listSosAlerts,
  listSosContacts,
  updateSosContact,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import {
  buildEmergencySmsMessage,
  buildSmsUri,
  isValidEmergencyPhone,
  loadLastKnownLocation,
  loadLocalSosContacts,
  loadOfflineHelpPack,
  saveScopedLastKnownLocation,
  saveLocalSosContacts,
  saveOfflineHelpPack,
} from "../utils/offlineSafety";
import ErrorBanner from "../components/ErrorBanner";

export default function SOS() {
  const { isAuthenticated, user } = useAuth();
  const unresolvedScopeRef = useRef(`unresolved-${Math.random().toString(36).slice(2)}`);
  const contactScope = isAuthenticated
    ? user?.id
      ? `account-${user.id}`
      : unresolvedScopeRef.current
    : "guest";
  const contactScopeRef = useRef(contactScope);
  contactScopeRef.current = contactScope;
  const [scopedLocation, setScopedLocation] = useState(() => ({
    scope: contactScope,
    value: loadLastKnownLocation(contactScope),
  }));
  const location = scopedLocation.scope === contactScope ? scopedLocation.value : null;
  const [scopedContacts, setScopedContacts] = useState(() => ({
    scope: contactScope,
    value: loadLocalSosContacts(contactScope),
  }));
  const contacts = scopedContacts.scope === contactScope ? scopedContacts.value : [];
  const [scopedAlerts, setScopedAlerts] = useState({ scope: contactScope, value: [] });
  const alerts = scopedAlerts.scope === contactScope ? scopedAlerts.value : [];
  const [scopedContactForm, setScopedContactForm] = useState({
    scope: contactScope,
    value: { name: "", phone: "", relationship: "" },
  });
  const contactForm =
    scopedContactForm.scope === contactScope
      ? scopedContactForm.value
      : { name: "", phone: "", relationship: "" };
  const setContactForm = (value) => setScopedContactForm({ scope: contactScope, value });
  const [scopedCustomNote, setScopedCustomNote] = useState({ scope: contactScope, value: "" });
  const customNote = scopedCustomNote.scope === contactScope ? scopedCustomNote.value : "";
  const setCustomNote = (value) => setScopedCustomNote({ scope: contactScope, value });
  const [scopedSmsStatus, setScopedSmsStatus] = useState({ scope: contactScope, value: "" });
  const smsStatus = scopedSmsStatus.scope === contactScope ? scopedSmsStatus.value : "";
  const setSmsStatus = (value) => setScopedSmsStatus({ scope: contactScope, value });
  const [scopedAlertStatus, setScopedAlertStatus] = useState({ scope: contactScope, value: "" });
  const alertStatus = scopedAlertStatus.scope === contactScope ? scopedAlertStatus.value : "";
  const setAlertStatus = (value) => setScopedAlertStatus({ scope: contactScope, value });
  const [scopedLocError, setScopedLocError] = useState({ scope: contactScope, value: "" });
  const locError = scopedLocError.scope === contactScope ? scopedLocError.value : "";
  const setLocError = (value) => setScopedLocError({ scope: contactScope, value });
  const [scopedError, setScopedError] = useState({ scope: contactScope, value: "" });
  const error = scopedError.scope === contactScope ? scopedError.value : "";
  const setError = (value) => setScopedError({ scope: contactScope, value });
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [pack, setPack] = useState(() => loadOfflineHelpPack());
  const [packNotice, setPackNotice] = useState("");
  const [gettingLoc, setGettingLoc] = useState(false);
  const [locationIsCurrent, setLocationIsCurrent] = useState(false);
  const [callNotice, setCallNotice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", relationship: "" });
  const [busy, setBusy] = useState(false);
  const smsSectionRef = useRef(null);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    contactScopeRef.current = contactScope;
    setScopedContacts({ scope: contactScope, value: loadLocalSosContacts(contactScope) });
    setScopedLocation({ scope: contactScope, value: loadLastKnownLocation(contactScope) });
    setLocationIsCurrent(false);
    setEditingId(null);
    setScopedAlerts({ scope: contactScope, value: [] });
  }, [contactScope]);

  // Refresh offline cache whenever online (non-blocking)
  useEffect(() => {
    if (!online) return;
    let active = true;
    getOfflineHelpPack()
      .then((data) => {
        if (!active) return;
        if (!saveOfflineHelpPack(data)) {
          setPackNotice("Live safety numbers loaded, but could not be saved to device storage for offline use.");
        } else {
          setPackNotice("");
        }
        setPack(data);
      })
      .catch(() => {
        if (active) {
          setPackNotice("Using cached offline safety numbers (live refresh unavailable right now).");
        }
      });
    return () => {
      active = false;
    };
  }, [online]);

  const loadPrivateContacts = useCallback(async () => {
    if (!isAuthenticated || !online) return;
    try {
      const [rows, alertRows] = await Promise.all([listSosContacts(), listSosAlerts()]);
      if (contactScopeRef.current !== contactScope) return;
      const localOnly = loadLocalSosContacts(contactScope).filter((contact) =>
        String(contact.id).startsWith("local-")
      );
      const combined = [...rows, ...localOnly].slice(0, 5);
      setScopedContacts({ scope: contactScope, value: combined });
      if (!saveLocalSosContacts(combined, contactScope)) {
        setError("Contacts loaded from your account but could not be cached on this device for offline use.");
      }
      setScopedAlerts({ scope: contactScope, value: alertRows });
    } catch (err) {
      if (contactScopeRef.current === contactScope) {
        if (err?.response?.status === 401) {
          setError("Session expired. Showing device-cached contacts. Sign in again to sync with your account.");
        } else {
          setError(getErrorMessage(err, "Could not load your private emergency contacts. Showing device-cached contacts."));
        }
      }
    }
  }, [contactScope, isAuthenticated, online]);

  useEffect(() => {
    loadPrivateContacts();
  }, [loadPrivateContacts]);

  const handleCaptureLocation = () => {
    setLocError("");
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported on this device.");
      return;
    }
    setGettingLoc(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const saved = saveScopedLastKnownLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, contactScope);
        setScopedLocation({ scope: contactScope, value: saved });
        setLocationIsCurrent(true);
        setLocError(saved.savedToDevice ? "" : "Location is available for this session but could not be saved on this device.");
        setGettingLoc(false);
      },
      (err) => {
        setGettingLoc(false);
        setLocError(
          err.code === 1
            ? "Location permission denied. You can still call 112 or prepare an SMS without GPS coordinates."
            : "Could not get GPS location right now. Last saved location (if any) is shown below."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    setError("");
    const name = contactForm.name.trim();
    const phone = contactForm.phone.trim();
    if (!name || !phone) {
      setError("Please enter both a contact name and phone number.");
      return;
    }
    if (!isValidEmergencyPhone(phone)) {
      setError("Please enter a valid phone number (3 to 15 digits, e.g. +919876543210).");
      return;
    }

    if (isAuthenticated && online) {
      setBusy(true);
      try {
        await addSosContact({
          name,
          phone,
          relationship: contactForm.relationship.trim() || null,
        });
        setContactForm({ name: "", phone: "", relationship: "" });
        loadPrivateContacts();
      } catch (err) {
        setError(getErrorMessage(err, "Could not save emergency contact."));
      } finally {
        setBusy(false);
      }
    } else {
      const updated = [
        ...contacts,
        {
          id: `local-${Date.now()}`,
          name,
          phone,
          relationship: contactForm.relationship.trim() || "",
          is_primary: contacts.length === 0,
        },
      ].slice(0, 5);
      setScopedContacts({ scope: contactScope, value: updated });
      if (!saveLocalSosContacts(updated, contactScope)) {
        setError("Contact is available for this session but could not be saved on this device.");
      }
      setContactForm({ name: "", phone: "", relationship: "" });
    }
  };

  const handleStartEdit = (c) => {
    setError("");
    setEditingId(c.id);
    setEditForm({
      name: c.name || "",
      phone: c.phone || "",
      relationship: c.relationship || "",
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: "", phone: "", relationship: "" });
  };

  const handleSaveEdit = async (e, c) => {
    e.preventDefault();
    setError("");
    const name = editForm.name.trim();
    const phone = editForm.phone.trim();
    if (!name || !phone) {
      setError("Contact name and phone number are required.");
      return;
    }
    if (!isValidEmergencyPhone(phone)) {
      setError("Please enter a valid phone number (3 to 15 digits).");
      return;
    }

    if (isAuthenticated && online && !String(c.id).startsWith("local-")) {
      setBusy(true);
      try {
        await updateSosContact(c.id, {
          name,
          phone,
          relationship: editForm.relationship.trim(),
        });
        setEditingId(null);
        loadPrivateContacts();
      } catch (err) {
        setError(getErrorMessage(err, "Could not update emergency contact."));
      } finally {
        setBusy(false);
      }
    } else {
      const updated = contacts.map((item) =>
        item.id === c.id
          ? { ...item, name, phone, relationship: editForm.relationship.trim() }
          : item
      );
      setScopedContacts({ scope: contactScope, value: updated });
      if (!saveLocalSosContacts(updated, contactScope)) {
        setError("Contact was updated for this session but could not be saved on this device.");
      }
      setEditingId(null);
    }
  };

  const handleRemoveContact = async (c) => {
    if (isAuthenticated && online && !String(c.id).startsWith("local-")) {
      try {
        await deleteSosContact(c.id);
        loadPrivateContacts();
      } catch (err) {
        setError(getErrorMessage(err, "Could not remove contact."));
      }
    } else {
      const updated = contacts.filter((x) => x.id !== c.id);
      setScopedContacts({ scope: contactScope, value: updated });
      if (!saveLocalSosContacts(updated, contactScope)) {
        setError("Contact was removed for this session but the change could not be saved on this device.");
      }
    }
  };

  const smsBody = buildEmergencySmsMessage({ customNote, location });

  const handlePrepareSms = (phone) => {
    setSmsStatus(
      `An SMS draft for ${phone} was requested. Check your SMS app and tap Send; Astitva cannot confirm delivery. Cellular service and device support are required.`
    );
  };

  const handleOnlineInternalAlert = async () => {
    if (!isAuthenticated || !online) return;
    setBusy(true); setError(""); setAlertStatus("");
    try {
      await createSosAlert({
        message: customNote.trim() || "SOS check-in logged by user.",
        latitude: location?.lat ?? null,
        longitude: location?.lng ?? null,
        location_timestamp: location?.timestamp || null,
        channel: "internal_log",
      });
      setAlertStatus(
        "Saved privately in your Astitva account ONLY. This has NOT been sent to police, 112, or your contacts."
      );
      loadPrivateContacts();
    } catch (err) {
      setError(getErrorMessage(err, "Could not log internal alert."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-sunsetred tracking-[0.2em]">EMERGENCY & OFFLINE SOS</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-offwhite mt-1">SOS Safety Center</h1>
          <p className="text-white/55 text-sm mt-1">आपातकालीन सहायता और सुरक्षा केंद्र</p>
        </div>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${
            online
              ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
              : "bg-orange/15 text-orange border-orange/40"
          }`}
        >
          {online ? "Online" : "Offline Mode (Cached Data)"}
        </span>
      </div>

      {/* Honest Offline Limitations Notice */}
      <div className="rounded-xl2 border border-sunsetred/40 bg-sunsetred/10 p-4 text-xs text-offwhite/90 leading-relaxed space-y-1">
        <p className="font-extrabold text-sunsetred uppercase tracking-wider">Important Limitations</p>
        <p>
          Cached helplines and safety steps work <strong>offline</strong>. Live nearby searches and online logs require internet.{" "}
          SMS requires cellular signal and <strong>you must tap Send</strong> in your phone&apos;s SMS app.
          Astitva <strong>never</strong> automatically contacts 112 or police on your behalf.
        </p>
      </div>

      {/* Prominent High-Contrast Emergency Actions */}
      <div className="card p-5 border-sunsetred/40 bg-gradient-to-br from-sunsetred/15 to-surface space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <a
            href="tel:112"
            onClick={() =>
              setCallNotice(
                "Opened phone dialer for 112 (Emergency Response Support System). Confirm and place the call on your device."
              )
            }
            className="flex items-center justify-center gap-3 rounded-xl2 bg-sunsetred text-[#1a1213] font-extrabold text-lg py-4 px-5 hover:brightness-110 transition-all text-center shadow-lg"
          >
            <span>📞 CALL 112 EMERGENCY</span>
          </a>
          {contacts.length > 0 ? (
            <a
              href={buildSmsUri(contacts[0].phone, smsBody)}
              onClick={() => handlePrepareSms(contacts[0].phone)}
              className="flex items-center justify-center gap-3 rounded-xl2 bg-coral/20 border-2 border-coral text-peach font-extrabold text-base py-4 px-5 hover:bg-coral/30 transition-all text-center"
            >
              <span>💬 Prepare Emergency SMS ({contacts[0].name})</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => smsSectionRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="flex items-center justify-center gap-3 rounded-xl2 bg-elevated border border-white/20 text-offwhite font-bold text-base py-4 px-5 hover:border-coral transition-all text-center"
            >
              <span>💬 Add Trusted Contact &amp; Prepare SMS</span>
            </button>
          )}
        </div>
        {callNotice && (
          <p className="text-xs text-peach font-medium">{callNotice}</p>
        )}
      </div>

      {packNotice && (
        <div className="rounded-xl border border-orange/30 bg-orange/10 px-4 py-2.5 text-xs text-orange">
          {packNotice}
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      {/* One-Tap Official Emergency Helplines */}
      <div className="card p-5 space-y-3">
        <h2 className="text-base font-extrabold text-offwhite">
          Call Official Emergency Helplines / आधिकारिक आपातकालीन नंबर
        </h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {(pack.cached_resources || []).filter((r) => r.contact_phone).slice(0, 6).map((r) => (
            <a
              key={r.id || r.contact_phone}
              href={`tel:${r.contact_phone}`}
              className="rounded-xl border border-white/10 bg-elevated p-4 hover:border-coral transition-colors block"
            >
              <p className="text-2xl font-extrabold text-peach">{r.contact_phone}</p>
              <p className="text-xs font-bold text-offwhite mt-1">{r.name}</p>
              <p className="text-[11px] text-white/45 mt-0.5 line-clamp-2">{r.description}</p>
            </a>
          ))}
        </div>
        {pack.cached_at && (
          <p className="text-[11px] text-white/35">
            Cached for offline use: {new Date(pack.cached_at).toLocaleString()}
          </p>
        )}
      </div>

      {/* Last Known Location */}
      <div className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-offwhite">Location Status / स्थान</h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  location
                    ? locationIsCurrent
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                      : "bg-orange/15 text-orange border-orange/40"
                    : "bg-white/10 text-white/60 border-white/15"
                }`}
              >
                {location ? (locationIsCurrent ? "Current" : "Last known") : "Unavailable"}
              </span>
            </div>
            <p className="text-xs text-white/50 mt-0.5">
              Stored privately on your device only unless you choose to include it in an SMS or log.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCaptureLocation}
            disabled={gettingLoc}
            className="btn-secondary !px-4 !py-2 text-xs"
          >
            {gettingLoc ? "Getting GPS..." : "Update Location"}
          </button>
        </div>

        {locError && <p className="text-xs text-orange">{locError}</p>}

        {location ? (
          <div className="rounded-xl bg-elevated border border-white/10 p-3 text-xs text-white/80">
            <p>
              <strong>Coordinates ({locationIsCurrent ? "Current" : "Last known"}):</strong>{" "}
              {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              {location.accuracy ? ` (±${Math.round(location.accuracy)}m)` : ""}
            </p>
            <p className="text-white/45 mt-0.5">
              Captured: {new Date(location.timestamp).toLocaleString()}
            </p>
          </div>
        ) : (
          <p className="text-xs text-white/45">
            Location unavailable. You can still call 112 or prepare an SMS without GPS coordinates.
          </p>
        )}
      </div>

      {/* Trusted Emergency Contacts & Prepared SMS */}
      <div ref={smsSectionRef} className="card p-5 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-offwhite">Trusted Contacts & Prepare SMS</h2>
          <p className="text-xs text-white/50">
            {isAuthenticated
              ? "Private to your account. An account-scoped copy is kept on this device for offline access."
              : "Stored only on this device. Sign in to keep contacts synced privately across devices."}
          </p>
        </div>

        <textarea
          rows={2}
          value={customNote}
          onChange={(e) => setCustomNote(e.target.value)}
          placeholder="Short emergency message (e.g., I feel unsafe near site gate, please call me)"
          className="input-field text-sm"
        />

        <div className="rounded-xl bg-elevated border border-white/10 p-3 text-xs text-white/75 whitespace-pre-wrap">
          {smsBody}
        </div>

        {smsStatus && (
          <div className="rounded-xl border border-orange/40 bg-orange/10 p-3 text-xs text-offwhite">
            <strong>Action needed:</strong> {smsStatus}
          </div>
        )}

        {contacts.length > 0 && (
          <div className="space-y-2">
            {contacts.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-elevated/60 p-3 space-y-2">
                {editingId === c.id ? (
                  <form onSubmit={(e) => handleSaveEdit(e, c)} className="grid sm:grid-cols-4 gap-2">
                    <input
                      required
                      aria-label="Edit contact name"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="input-field !py-1.5 text-xs"
                    />
                    <input
                      required
                      aria-label="Edit contact phone"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="input-field !py-1.5 text-xs"
                    />
                    <input
                      aria-label="Edit contact relationship"
                      placeholder="Relation (optional)"
                      value={editForm.relationship}
                      onChange={(e) => setEditForm({ ...editForm, relationship: e.target.value })}
                      className="input-field !py-1.5 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button type="submit" disabled={busy} className="btn-primary !px-3 !py-1.5 text-xs">
                        Save
                      </button>
                      <button type="button" onClick={handleCancelEdit} className="btn-secondary !px-3 !py-1.5 text-xs">
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-offwhite">
                        {c.name} {c.relationship ? <span className="text-xs font-normal text-white/45">({c.relationship})</span> : null}
                      </p>
                      <p className="text-xs text-white/60">{c.phone}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <a href={`tel:${c.phone}`} className="btn-secondary !px-3 !py-1.5 text-xs">Call</a>
                      <a
                        href={buildSmsUri(c.phone, smsBody)}
                        onClick={() => handlePrepareSms(c.phone)}
                        className="btn-primary !px-3 !py-1.5 text-xs"
                      >
                        Open SMS Draft
                      </a>
                      <button type="button" onClick={() => handleStartEdit(c)} className="text-peach font-semibold px-2 hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleRemoveContact(c)} className="text-sunsetred font-semibold px-2 hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddContact} className="grid sm:grid-cols-4 gap-2 pt-2 border-t border-white/5">
          <input
            required
            placeholder="Contact name"
            value={contactForm.name}
            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
            className="input-field !py-2 text-xs"
          />
          <input
            required
            placeholder="Phone number"
            value={contactForm.phone}
            onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
            className="input-field !py-2 text-xs"
          />
          <input
            placeholder="Relation (optional)"
            value={contactForm.relationship}
            onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
            className="input-field !py-2 text-xs"
          />
          <button type="submit" disabled={busy || contacts.length >= 5} className="btn-secondary !py-2 text-xs disabled:opacity-40">
            + Add Contact
          </button>
        </form>

        {/* Online Internal Log Workflow */}
        <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-white/50">
            Optional online log inside your private Astitva account (does <strong>NOT</strong> notify police or 112).
          </p>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleOnlineInternalAlert}
              disabled={!online || busy}
              className="btn-secondary !px-4 !py-2 text-xs disabled:opacity-40"
            >
              {online ? "Save Internal SOS Log" : "Requires Internet"}
            </button>
          ) : (
            <Link to="/login" className="text-xs font-semibold text-coral hover:underline">
              Sign in to log alerts privately
            </Link>
          )}
        </div>
        {alertStatus && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            {alertStatus}
          </div>
        )}
      </div>

      {/* Offline Safety Instructions */}
      <div className="card p-5 grid md:grid-cols-2 gap-5">
        <div>
          <h3 className="text-xs font-bold text-peach uppercase tracking-wider mb-2">Safety Steps (English)</h3>
          <ul className="space-y-1.5 text-xs text-white/80">
            {(pack.safety_steps_en || []).map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold text-peach uppercase tracking-wider mb-2">सुरक्षा कदम (हिन्दी)</h3>
          <ul className="space-y-1.5 text-xs text-white/80">
            {(pack.safety_steps_hi || []).map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="card p-5 space-y-2">
          <h3 className="text-xs font-bold text-peach uppercase tracking-wider">Recent Internal SOS Logs</h3>
          {alerts.slice(0, 5).map((a) => (
            <div key={a.id} className="text-xs border-l-2 border-coral/40 pl-3 py-1 text-white/75">
              <p className="font-semibold text-offwhite">{a.message}</p>
              <p className="text-white/40">
                {new Date(a.created_at).toLocaleString()} • Status: Not sent to authorities (internal log only)
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

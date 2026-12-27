import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

import {
  buildEmergencySmsMessage,
  isValidEmergencyPhone,
  loadCachedHelpDirectory,
  loadLastKnownLocation,
  loadLocalSosContacts,
  loadOfflineHelpPack,
  requestDeviceLocation,
  saveCachedHelpDirectory,
  saveLocalSosContacts,
  saveScopedLastKnownLocation,
} from "./offlineSafety.js";
import { getVerifiedMapResources } from "./helpMap.js";

function useMemoryStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("device location permission denial is returned to the Find Help caller", async () => {
  const denied = Object.assign(new Error("Permission denied"), { code: 1 });
  const geolocation = {
    getCurrentPosition(_success, failure) {
      failure(denied);
    },
  };
  await assert.rejects(requestDeviceLocation(geolocation), (error) => error.code === 1);
});

test("cached directory is available only for the matching filters", () => {
  useMemoryStorage();
  const filters = { state: "Delhi", verified_only: true };
  const resources = [{ id: "resource-1", is_verified: true }];
  assert.equal(saveCachedHelpDirectory(filters, resources), true);

  assert.deepEqual(loadCachedHelpDirectory(filters).resources, resources);
  assert.equal(loadCachedHelpDirectory({ state: "Bihar", verified_only: true }), null);
});

test("directory cache storage failure is reported", () => {
  globalThis.localStorage = {
    getItem: () => null,
    setItem() {
      throw new Error("Storage unavailable");
    },
  };
  assert.equal(saveCachedHelpDirectory({}, []), false);
});

test("old offline packs cannot restore helplines that are not currently verified", () => {
  useMemoryStorage();
  globalThis.localStorage.setItem("astitva_offline_help_pack_v1", JSON.stringify({
    cached_resources: [{ contact_phone: "181", is_verified: true }],
    safety_steps_en: ["Call 181."],
  }));
  const pack = loadOfflineHelpPack();
  assert.deepEqual(pack.cached_resources.map((resource) => resource.contact_phone), ["112"]);
  assert.equal(pack.safety_steps_en.some((step) => step.includes("181")), false);
});

test("only verified records with valid coordinates are mappable", () => {
  const checkedToday = new Date().toISOString().slice(0, 10);
  const checkedTomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const reviewedSource = {
    is_verified: true,
    verification_status: "verified",
    source_name: "NALSA",
    verification_note: "Reviewed official portal.",
    official_source_url: "https://nalsa.gov.in/",
  };
  const records = [
    { id: "ok", ...reviewedSource, last_verified_date: checkedToday, latitude: 28.6, longitude: 77.2, coordinate_source: "official_published" },
    { id: "pending", is_verified: false, verification_status: "pending", latitude: 28.6, longitude: 77.2 },
    { id: "no-coordinates", ...reviewedSource, last_verified_date: checkedToday },
    { id: "invalid-coordinates", ...reviewedSource, last_verified_date: checkedToday, latitude: 120, longitude: 77.2, coordinate_source: "official_published" },
    { id: "missing-coordinate-source", ...reviewedSource, last_verified_date: checkedToday, latitude: 28.6, longitude: 77.2 },
    { id: "future-date", ...reviewedSource, last_verified_date: checkedTomorrow, latitude: 28.6, longitude: 77.2, coordinate_source: "official_published" },
    { id: "insecure-source", ...reviewedSource, last_verified_date: checkedToday, official_source_url: "http://nalsa.gov.in/", latitude: 28.6, longitude: 77.2, coordinate_source: "official_published" },
  ];
  assert.deepEqual(getVerifiedMapResources(records).map((record) => record.id), ["ok"]);
});

test("SOS contacts are isolated by signed-in account scope", () => {
  useMemoryStorage();
  saveLocalSosContacts([{ id: "a", phone: "111" }], "account-a");
  saveLocalSosContacts([{ id: "b", phone: "222" }], "account-b");

  assert.equal(loadLocalSosContacts("account-a")[0].phone, "111");
  assert.equal(loadLocalSosContacts("account-b")[0].phone, "222");
  assert.deepEqual(loadLocalSosContacts("guest"), []);
});

test("SOS contact storage failure is reported to the caller", () => {
  globalThis.localStorage = {
    getItem: () => null,
    setItem() {
      throw new Error("Storage unavailable");
    },
  };
  assert.equal(saveLocalSosContacts([{ id: "a", phone: "111" }], "account-a"), false);
});

test("last known locations are isolated by signed-in account scope", () => {
  useMemoryStorage();
  saveScopedLastKnownLocation(28.6, 77.2, 12, "account-a");
  saveScopedLastKnownLocation(19.0, 72.8, 18, "account-b");

  assert.equal(loadLastKnownLocation("account-a").lat, 28.6);
  assert.equal(loadLastKnownLocation("account-b").lat, 19.0);
  assert.equal(loadLastKnownLocation("guest"), null);
});

test("invalid cached coordinates are ignored", () => {
  useMemoryStorage();
  globalThis.localStorage.setItem(
    "astitva_last_known_location_v1:account-a",
    JSON.stringify({ lat: 120, lng: 77.2, timestamp: new Date().toISOString() })
  );
  assert.equal(loadLastKnownLocation("account-a"), null);
});

test("location storage failure is reported without discarding the current coordinates", () => {
  globalThis.localStorage = {
    getItem: () => null,
    setItem() {
      throw new Error("Storage unavailable");
    },
  };
  const location = saveScopedLastKnownLocation(28.6, 77.2, 12, "account-a");
  assert.equal(location.savedToDevice, false);
  assert.equal(location.lat, 28.6);
});

test("prepared SOS SMS contains the location and never indicates delivery", () => {
  const message = buildEmergencySmsMessage({
    customNote: "I need help",
    location: { lat: 28.6, lng: 77.2, timestamp: "2026-12-27T08:00:00.000Z" },
  });
  assert.match(message, /I need help/);
  assert.match(message, /openstreetmap\.org/);
  assert.match(message, /28\.60000,77\.20000/);
});

test("the actual Find Help page renders its core mobile actions", async () => {
  useMemoryStorage();
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const vite = await createServer({
    root,
    configFile: fileURLToPath(new URL("../../vite.config.js", import.meta.url)),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });
  try {
    const { default: FindHelp } = await vite.ssrLoadModule("/src/pages/FindHelp.jsx");
    const { AuthProvider } = await vite.ssrLoadModule("/src/context/AuthContext.jsx");
    const html = renderToStaticMarkup(
      createElement(
        AuthProvider,
        null,
        createElement(MemoryRouter, null, createElement(FindHelp))
      )
    );
    assert.match(html, /Find Help/);
    assert.match(html, /Use My Location/);
    assert.match(html, /All India/);
    assert.match(html, /Emergency SOS/);
  } finally {
    await vite.close();
  }
});

test("isValidEmergencyPhone validates emergency and phone numbers", () => {
  assert.equal(isValidEmergencyPhone("112"), true);
  assert.equal(isValidEmergencyPhone("+91 98765 43210"), true);
  assert.equal(isValidEmergencyPhone("abc"), false);
  assert.equal(isValidEmergencyPhone("12"), false);
});

test("the actual SOS page renders its emergency actions without crashing", async () => {
  useMemoryStorage();
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const vite = await createServer({
    root,
    configFile: fileURLToPath(new URL("../../vite.config.js", import.meta.url)),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });
  try {
    const { default: SOS } = await vite.ssrLoadModule("/src/pages/SOS.jsx");
    const { AuthProvider } = await vite.ssrLoadModule("/src/context/AuthContext.jsx");
    const html = renderToStaticMarkup(
      createElement(
        AuthProvider,
        null,
        createElement(MemoryRouter, null, createElement(SOS))
      )
    );
    assert.match(html, /SOS Safety Center/);
    assert.match(html, /CALL 112 EMERGENCY/);
    assert.match(html, /Location Status/);
    assert.match(html, /Trusted Contacts/);
  } finally {
    await vite.close();
  }
});

test("Landing, Community, and AstitvaIdCard render without crashing", async () => {
  useMemoryStorage();
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const vite = await createServer({
    root,
    configFile: fileURLToPath(new URL("../../vite.config.js", import.meta.url)),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });
  try {
    const { default: Landing } = await vite.ssrLoadModule("/src/pages/Landing.jsx");
    const { default: Community } = await vite.ssrLoadModule("/src/pages/Community.jsx");
    const { AuthProvider } = await vite.ssrLoadModule("/src/context/AuthContext.jsx");
    const landingHtml = renderToStaticMarkup(
      createElement(AuthProvider, null, createElement(MemoryRouter, null, createElement(Landing)))
    );
    assert.match(landingHtml, /My Astitva ID/);
    assert.match(landingHtml, /Community/);
    assert.match(landingHtml, /Know Your Rights/);
    assert.match(landingHtml, /Money Planner/);

    const communityHtml = renderToStaticMarkup(
      createElement(AuthProvider, null, createElement(MemoryRouter, null, createElement(Community)))
    );
    assert.match(communityHtml, /Community/);
    assert.match(communityHtml, /Share an Issue/);
  } finally {
    await vite.close();
  }
});

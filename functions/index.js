const crypto = require("crypto");
const admin = require("firebase-admin");
const { setGlobalOptions } = require("firebase-functions/v2");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");

admin.initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 20 });

const db = admin.firestore();
const auth = admin.auth();

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ADMIN_ROLES = new Set(["admin", "ceo"]);
const SECURITY_ROLES = new Set(["security", "ceo"]);
const RESIDENT_ROLES = new Set(["resident", "renter", "ceo"]);
const ALL_ROLES = new Set(["resident", "renter", "security", "admin", "ceo"]);
const ALLOWED_PASS_TYPES = new Set(["gate_pass", "beach_pass"]);
const ALLOWED_STATUS = new Set(["active", "banned", "timeout"]);

function toText(value, maxLen = 180) {
  return String(value || "").trim().slice(0, maxLen);
}

function toUpperText(value, maxLen = 180) {
  return toText(value, maxLen).toUpperCase();
}

function assertOrThrow(ok, code, message) {
  if (!ok) throw new HttpsError(code, message);
}

function parseLeaseDate(raw, endOfDay = false) {
  const value = toText(raw, 32);
  if (!value) return null;
  const isoDay = /^\d{4}-\d{2}-\d{2}$/;
  if (isoDay.test(value)) return new Date(value + (endOfDay ? "T23:59:59" : "T00:00:00"));
  const dt = new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function checkLease(profile, now = Date.now()) {
  const startRaw = profile.leaseStart || profile.startDate || "";
  const endRaw = profile.leaseEnd || profile.endDate || "";

  if (startRaw) {
    const start = parseLeaseDate(startRaw, false);
    if (start && now < start.getTime()) return { ok: false, reason: `Lease starts on ${startRaw}.` };
  }
  if (endRaw) {
    const end = parseLeaseDate(endRaw, true);
    if (end && now > end.getTime()) return { ok: false, reason: "Lease ended." };
  }
  return { ok: true, reason: "" };
}

function checkAccount(profile, opts = {}) {
  const now = Date.now();
  const status = toText(profile.status || "active", 20) || "active";
  if (status === "banned") return { ok: false, reason: "Account is banned." };
  if (status === "timeout") {
    const until = Number(profile.timeoutUntil || 0);
    if (until > now) return { ok: false, reason: `Account is timed out until ${new Date(until).toLocaleString()}.` };
  }
  if (opts.requireBadge && profile.canUseIdBadge === false) {
    return { ok: false, reason: "ID badge access disabled by admin." };
  }
  return { ok: true, reason: "" };
}

async function getCaller(request) {
  const uid = request.auth && request.auth.uid;
  assertOrThrow(!!uid, "unauthenticated", "Sign-in is required.");

  const profileSnap = await db.collection("users").doc(uid).get();
  assertOrThrow(profileSnap.exists, "permission-denied", "User profile not found.");

  const profile = profileSnap.data() || {};
  const roleFromClaims =
    request.auth &&
    request.auth.token &&
    typeof request.auth.token.role === "string"
      ? request.auth.token.role
      : "";

  const role = roleFromClaims || toText(profile.role, 24);
  return { uid, role, profile };
}

function assertRole(user, allowedRoles) {
  assertOrThrow(allowedRoles.has(user.role), "permission-denied", `Role ${user.role || "unknown"} is not allowed.`);
}

function getQrSecret() {
  const secret = process.env.SMARTGATE_QR_SECRET || "";
  assertOrThrow(secret.length >= 16, "failed-precondition", "SMARTGATE_QR_SECRET is missing or too short.");
  return secret;
}

function signEncoded(encoded) {
  return crypto.createHmac("sha256", getQrSecret()).update(encoded).digest("base64url");
}

function safeEquals(a, b) {
  return toText(a, 300).toLowerCase() === toText(b, 300).toLowerCase();
}

function signPayload(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signEncoded(encoded);
  return `SG2.${encoded}.${sig}`;
}

function verifyPayload(token) {
  if (typeof token !== "string" || !token.startsWith("SG2.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const encoded = parts[1];
  const sig = parts[2];
  const expected = signEncoded(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch (_err) {
    return null;
  }
}

async function getUserProfile(uid) {
  if (!uid) return null;
  const snap = await db.collection("users").doc(uid).get();
  return snap.exists ? snap.data() || {} : null;
}

async function enrichOwnerIdentity(ownerUid) {
  if (!ownerUid) return { ownerName: "", ownerPhotoUrl: "" };
  const owner = await getUserProfile(ownerUid);
  if (!owner) return { ownerName: "", ownerPhotoUrl: "" };
  return {
    ownerName: owner.name || "",
    ownerPhotoUrl: owner.photoUrl || owner.profilePhotoUrl || owner.avatarUrl || "",
  };
}

function baseScanResult(qrText) {
  return {
    qrTextNormalized: toText(qrText, 1000),
    qrType: "invalid",
    ownerName: "",
    ownerUid: "",
    ownerPhotoUrl: "",
    guestName: "",
    unitId: "",
    vehicleId: "",
    passType: "",
    guestDocId: "",
    guestQrId: "",
    canGrant: false,
    validationMessage: "QR not recognized.",
  };
}

async function resolveGuestRecordByQrId(qrId) {
  const snap = await db.collection("guestQRCodes").where("qrId", "==", qrId).limit(1).get();
  if (snap.empty) return null;
  return { id: snap.docs[0].id, data: snap.docs[0].data() || {} };
}

async function wasGuestUsed(guestQrId) {
  if (!guestQrId) return false;
  try {
    const snap = await db
      .collection("accessLogs")
      .where("guestQrId", "==", guestQrId)
      .where("result", "==", "Access Granted")
      .limit(1)
      .get();
    return !snap.empty;
  } catch (_err) {
    return false;
  }
}

async function resolveScanInternal(rawQrText) {
  const out = baseScanResult(rawQrText);
  const normalized = out.qrTextNormalized;
  const now = Date.now();
  if (!normalized) {
    out.validationMessage = "Empty QR.";
    return out;
  }

  // SG2 signed format
  const signed = verifyPayload(normalized);
  if (signed) {
    if (signed.type === "guest") {
      out.qrType = "guest";
      out.guestQrId = toText(signed.qrId, 120);
      const guest = await resolveGuestRecordByQrId(out.guestQrId);
      if (!guest) {
        out.validationMessage = "Guest pass not found.";
        return out;
      }

      out.guestDocId = guest.id;
      out.ownerUid = toText(guest.data.ownerId, 128);
      out.ownerName = toText(guest.data.ownerName, 120);
      out.guestName = toText(guest.data.guestName, 120);
      out.unitId = toText(guest.data.unitId, 120);
      out.vehicleId = toUpperText(guest.data.vehicleId, 64);
      out.passType = toText(guest.data.passType || "gate_pass", 24);

      const identity = await enrichOwnerIdentity(out.ownerUid);
      if (identity.ownerName) out.ownerName = identity.ownerName;
      out.ownerPhotoUrl = identity.ownerPhotoUrl;

      const payloadMatch =
        safeEquals(signed.qrId, guest.data.qrId) &&
        safeEquals(signed.ownerId, guest.data.ownerId) &&
        safeEquals(signed.unitId, guest.data.unitId) &&
        safeEquals(signed.guestName, guest.data.guestName) &&
        safeEquals(signed.vehicleId, guest.data.vehicleId) &&
        safeEquals(signed.passType || "gate_pass", guest.data.passType || "gate_pass");

      if (!payloadMatch) {
        out.validationMessage = "QR payload does not match stored guest details.";
        return out;
      }
      if (Number(signed.exp || 0) < now) {
        out.validationMessage = "Guest pass token expired.";
        return out;
      }
      if (Number(guest.data.expiresAt || 0) < now) {
        out.validationMessage = "Guest pass is expired.";
        return out;
      }
      if (guest.data.usedAt || (await wasGuestUsed(out.guestQrId))) {
        out.validationMessage = "Guest pass already used.";
        return out;
      }

      out.canGrant = true;
      out.validationMessage = "";
      return out;
    }

    if (signed.type === "residentBadge") {
      out.qrType = "daily_id";
      out.ownerUid = toText(signed.uid, 128);
      out.ownerName = toText(signed.ownerName, 120);
      out.unitId = toText(signed.unitId, 120);

      const userProfile = await getUserProfile(out.ownerUid);
      if (!userProfile) {
        out.validationMessage = "Resident profile not found.";
        return out;
      }
      out.ownerName = toText(userProfile.name || out.ownerName, 120);
      out.unitId = toText(userProfile.unitid || out.unitId, 120);
      out.ownerPhotoUrl = toText(userProfile.photoUrl || userProfile.profilePhotoUrl || userProfile.avatarUrl || "", 1000);

      const role = toText(userProfile.role, 24);
      if (!RESIDENT_ROLES.has(role)) {
        out.validationMessage = "ID badge owner role is not valid.";
        return out;
      }

      const account = checkAccount(userProfile, { requireBadge: true });
      if (!account.ok) {
        out.validationMessage = account.reason;
        return out;
      }
      if (role === "renter") {
        const lease = checkLease(userProfile, now);
        if (!lease.ok) {
          out.validationMessage = lease.reason;
          return out;
        }
      }

      const today = new Date().toISOString().slice(0, 10);
      if (toText(signed.dateText, 20) !== today) {
        out.validationMessage = "ID badge date is not today.";
        return out;
      }
      if (Number(signed.exp || 0) < now) {
        out.validationMessage = "ID badge token expired.";
        return out;
      }

      out.canGrant = true;
      out.validationMessage = "";
      return out;
    }
  }

  // SG1 guest (legacy)
  if (normalized.startsWith("SG1|G|")) {
    const parts = normalized.split("|");
    if (parts.length >= 7) {
      const qrId = toText(parts[2], 120);
      const guest = await resolveGuestRecordByQrId(qrId);
      out.qrType = "guest";
      out.guestQrId = qrId;
      if (!guest) {
        out.validationMessage = "Guest pass not found.";
        return out;
      }
      out.guestDocId = guest.id;
      out.ownerUid = toText(guest.data.ownerId, 128);
      out.ownerName = toText(guest.data.ownerName, 120);
      out.guestName = toText(guest.data.guestName, 120);
      out.unitId = toText(guest.data.unitId, 120);
      out.vehicleId = toUpperText(guest.data.vehicleId, 64);
      out.passType = toText(guest.data.passType || "gate_pass", 24);

      const identity = await enrichOwnerIdentity(out.ownerUid);
      if (identity.ownerName) out.ownerName = identity.ownerName;
      out.ownerPhotoUrl = identity.ownerPhotoUrl;

      const payloadMatch =
        safeEquals(parts[2], guest.data.qrId) &&
        safeEquals(parts[3], guest.data.unitId) &&
        safeEquals(parts[4], guest.data.guestName) &&
        safeEquals(parts[5], guest.data.vehicleId) &&
        safeEquals(parts[6], guest.data.passType || "gate_pass");

      if (!payloadMatch) {
        out.validationMessage = "QR payload does not match stored guest details.";
        return out;
      }
      if (Number(guest.data.expiresAt || 0) < now) {
        out.validationMessage = "Guest pass is expired.";
        return out;
      }
      if (guest.data.usedAt || (await wasGuestUsed(out.guestQrId))) {
        out.validationMessage = "Guest pass already used.";
        return out;
      }
      out.canGrant = true;
      out.validationMessage = "";
      return out;
    }
  }

  // SG1 resident badge (legacy)
  if (normalized.startsWith("SG1|R|")) {
    const parts = normalized.split("|");
    if (parts.length >= 6) {
      out.qrType = "daily_id";
      out.ownerUid = toText(parts[2], 128);
      out.unitId = toText(parts[3], 120);
      out.ownerName = toText(parts[4], 120);
      const dateText = toText(parts[5], 20);
      const today = new Date().toISOString().slice(0, 10);

      const userProfile = await getUserProfile(out.ownerUid);
      if (!userProfile) {
        out.validationMessage = "Resident profile not found.";
        return out;
      }
      out.ownerName = toText(userProfile.name || out.ownerName, 120);
      out.unitId = toText(userProfile.unitid || out.unitId, 120);
      out.ownerPhotoUrl = toText(userProfile.photoUrl || userProfile.profilePhotoUrl || userProfile.avatarUrl || "", 1000);

      const role = toText(userProfile.role, 24);
      if (!RESIDENT_ROLES.has(role)) {
        out.validationMessage = "ID badge owner role is not valid.";
        return out;
      }
      const account = checkAccount(userProfile, { requireBadge: true });
      if (!account.ok) {
        out.validationMessage = account.reason;
        return out;
      }
      if (role === "renter") {
        const lease = checkLease(userProfile, now);
        if (!lease.ok) {
          out.validationMessage = lease.reason;
          return out;
        }
      }
      if (dateText !== today) {
        out.validationMessage = "ID badge date is not today.";
        return out;
      }

      out.canGrant = true;
      out.validationMessage = "";
      return out;
    }
  }

  // Legacy unit-date format
  const legacy = normalized.match(/^(.+)-(\d{4}-\d{2}-\d{2})$/);
  if (legacy) {
    out.qrType = "daily_id";
    const unitId = toText(legacy[1], 120);
    const dateText = toText(legacy[2], 20);
    const today = new Date().toISOString().slice(0, 10);
    out.unitId = unitId;
    if (dateText !== today) {
      out.validationMessage = "ID badge date is not today.";
      return out;
    }
    const snap = await db.collection("users").where("unitid", "==", unitId).limit(1).get();
    if (snap.empty) {
      out.validationMessage = "Resident profile not found.";
      return out;
    }
    const doc = snap.docs[0];
    const profile = doc.data() || {};
    const role = toText(profile.role, 24);
    if (!RESIDENT_ROLES.has(role)) {
      out.validationMessage = "ID badge owner role is not valid.";
      return out;
    }
    const account = checkAccount(profile, { requireBadge: true });
    if (!account.ok) {
      out.validationMessage = account.reason;
      return out;
    }
    if (role === "renter") {
      const lease = checkLease(profile, now);
      if (!lease.ok) {
        out.validationMessage = lease.reason;
        return out;
      }
    }
    out.ownerUid = doc.id;
    out.ownerName = toText(profile.name, 120);
    out.ownerPhotoUrl = toText(profile.photoUrl || profile.profilePhotoUrl || profile.avatarUrl || "", 1000);
    out.canGrant = true;
    out.validationMessage = "";
    return out;
  }

  return out;
}

async function syncUserClaims(uid, patch) {
  try {
    const record = await auth.getUser(uid);
    const claims = Object.assign({}, record.customClaims || {});
    if (typeof patch.role === "string" && patch.role) claims.role = patch.role;
    if (Object.prototype.hasOwnProperty.call(patch, "gate")) {
      if (patch.gate) claims.gate = patch.gate;
      else delete claims.gate;
    }
    await auth.setCustomUserClaims(uid, claims);
  } catch (err) {
    logger.warn("syncUserClaims warning", { uid, message: err.message || String(err) });
  }
}

exports.createResidentBadge = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, RESIDENT_ROLES);

  const account = checkAccount(caller.profile, { requireBadge: true });
  assertOrThrow(account.ok, "permission-denied", account.reason);
  if (caller.role === "renter") {
    const lease = checkLease(caller.profile);
    assertOrThrow(lease.ok, "permission-denied", lease.reason);
  }

  const dateText = new Date().toISOString().slice(0, 10);
  const exp = new Date(dateText + "T23:59:59Z").getTime();
  const payload = {
    v: "SG2",
    type: "residentBadge",
    uid: caller.uid,
    unitId: toText(caller.profile.unitid, 120),
    ownerName: toText(caller.profile.name, 120),
    dateText,
    iat: Date.now(),
    exp,
  };

  return { qrPayload: signPayload(payload), dateText, exp, passVersion: "SG2" };
});

exports.createGuestPass = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, RESIDENT_ROLES);

  const account = checkAccount(caller.profile);
  assertOrThrow(account.ok, "permission-denied", account.reason);
  if (caller.role === "renter") {
    const lease = checkLease(caller.profile);
    assertOrThrow(lease.ok, "permission-denied", lease.reason);
  }
  assertOrThrow(caller.profile.canGenerateGuests !== false, "permission-denied", "Guest pass generation is disabled for this account.");

  const payload = request.data || {};
  const guestName = toText(payload.guestName, 120);
  const vehicleId = toUpperText(payload.vehicleId, 64);
  const passType = toText(payload.passType || "gate_pass", 24);

  assertOrThrow(guestName.length >= 2, "invalid-argument", "Guest name is required.");
  assertOrThrow(vehicleId.length >= 2, "invalid-argument", "Vehicle ID is required.");
  assertOrThrow(ALLOWED_PASS_TYPES.has(passType), "invalid-argument", "Invalid pass type.");

  const dailyLimit = 40;
  const from = Date.now() - ONE_DAY_MS;
  const recentSnap = await db
    .collection("guestQRCodes")
    .where("ownerId", "==", caller.uid)
    .where("createdAt", ">=", from)
    .get();
  assertOrThrow(recentSnap.size < dailyLimit, "resource-exhausted", "Daily guest pass limit reached.");

  const ref = db.collection("guestQRCodes").doc();
  const qrId = `G-${ref.id}`;
  const expiresAt = Date.now() + ONE_DAY_MS;
  const unitId = toText(caller.profile.unitid, 120);
  const ownerName = toText(caller.profile.name, 120);
  const signedPayload = {
    v: "SG2",
    type: "guest",
    qrId,
    ownerId: caller.uid,
    unitId,
    guestName,
    vehicleId,
    passType,
    iat: Date.now(),
    exp: expiresAt,
  };
  const qrPayload = signPayload(signedPayload);

  await ref.set({
    ownerId: caller.uid,
    ownerName,
    unitId,
    guestName,
    vehicleId,
    passType,
    qrId,
    qrPayload,
    passVersion: "SG2",
    createdAt: Date.now(),
    expiresAt,
  });

  return { qrId, qrPayload, passVersion: "SG2", ownerName, unitId, guestName, vehicleId, passType, expiresAt };
});

exports.createRenterRequest = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, RESIDENT_ROLES);
  assertOrThrow(caller.profile.canRequestRenter !== false, "permission-denied", "Renter request is disabled for this account.");

  const data = request.data || {};
  const name = toText(data.name, 120);
  const email = toText(data.email, 190).toLowerCase();
  const unitId = toText(data.unitId, 120);
  const startDate = toText(data.startDate, 20);
  const endDate = toText(data.endDate, 20);
  const note = toText(data.note, 500);

  assertOrThrow(name.length >= 2, "invalid-argument", "Name is required.");
  assertOrThrow(email.includes("@"), "invalid-argument", "Valid email is required.");
  assertOrThrow(unitId.length >= 1, "invalid-argument", "Unit ID is required.");
  assertOrThrow(!!parseLeaseDate(startDate), "invalid-argument", "Lease start date is invalid.");
  assertOrThrow(!!parseLeaseDate(endDate, true), "invalid-argument", "Lease end date is invalid.");

  const ref = await db.collection("renterRequests").add({
    name,
    email,
    unitId,
    startDate,
    endDate,
    note,
    status: "pending",
    createdAt: Date.now(),
    requesterUid: caller.uid,
    requesterName: toText(caller.profile.name, 120),
    requesterUnit: toText(caller.profile.unitid, 120),
  });

  return { requestId: ref.id };
});

exports.voteCommunityNews = onCall(async (request) => {
  const caller = await getCaller(request);
  const account = checkAccount(caller.profile);
  assertOrThrow(account.ok, "permission-denied", account.reason);

  const data = request.data || {};
  const postId = toText(data.postId, 128);
  const vote = Number(data.vote || 0);
  assertOrThrow(postId.length > 0, "invalid-argument", "postId is required.");
  assertOrThrow(vote === -1 || vote === 0 || vote === 1, "invalid-argument", "vote must be -1, 0, or 1.");

  const ref = db.collection("communityNews").doc(postId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    assertOrThrow(snap.exists, "not-found", "Post not found.");

    const post = snap.data() || {};
    const voteBy = Object.assign({}, post.voteBy || {});
    const prev = Number(voteBy[caller.uid] || 0);
    let likes = Number(post.likes || 0);
    let dislikes = Number(post.dislikes || 0);

    if (vote === 0 || prev === vote) {
      if (prev === 1) likes = Math.max(0, likes - 1);
      if (prev === -1) dislikes = Math.max(0, dislikes - 1);
      delete voteBy[caller.uid];
    } else {
      voteBy[caller.uid] = vote;
      if (prev === 1) likes = Math.max(0, likes - 1);
      if (prev === -1) dislikes = Math.max(0, dislikes - 1);
      if (vote === 1) likes += 1;
      if (vote === -1) dislikes += 1;
    }
    tx.set(ref, { voteBy, likes, dislikes }, { merge: true });
  });

  const updated = await ref.get();
  const dataOut = updated.data() || {};
  return {
    likes: Number(dataOut.likes || 0),
    dislikes: Number(dataOut.dislikes || 0),
    myVote: Number((dataOut.voteBy && dataOut.voteBy[caller.uid]) || 0),
  };
});

exports.postCommunityNews = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);

  const data = request.data || {};
  const title = toText(data.title, 180);
  const body = toText(data.body, 4000);
  const imageUrl = toText(data.imageUrl, 1500000);
  assertOrThrow(title.length >= 2, "invalid-argument", "Title is required.");
  assertOrThrow(body.length >= 2, "invalid-argument", "Body is required.");

  const ref = await db.collection("communityNews").add({
    title,
    body,
    imageUrl: imageUrl || "",
    postedBy: toText(caller.profile.name || "Admin", 120),
    createdAt: Date.now(),
    likes: 0,
    dislikes: 0,
    voteBy: {},
  });

  return { postId: ref.id };
});

exports.deleteCommunityNews = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);
  const postId = toText(request.data && request.data.postId, 128);
  assertOrThrow(postId.length > 0, "invalid-argument", "postId is required.");
  await db.collection("communityNews").doc(postId).delete();
  return { ok: true };
});

exports.upsertUserProfile = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);

  const data = request.data || {};
  const uid = toText(data.uid, 128);
  assertOrThrow(uid.length > 0, "invalid-argument", "uid is required.");

  const update = {};
  if (Object.prototype.hasOwnProperty.call(data, "name")) update.name = toText(data.name, 120);
  if (Object.prototype.hasOwnProperty.call(data, "email")) update.email = toText(data.email, 190).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(data, "unitid")) update.unitid = toText(data.unitid, 120);
  if (Object.prototype.hasOwnProperty.call(data, "role")) {
    const role = toText(data.role, 24);
    assertOrThrow(ALL_ROLES.has(role), "invalid-argument", "Invalid role.");
    update.role = role;
  }
  if (Object.prototype.hasOwnProperty.call(data, "status")) {
    const status = toText(data.status, 24);
    assertOrThrow(ALLOWED_STATUS.has(status), "invalid-argument", "Invalid status.");
    update.status = status;
  }
  if (Object.prototype.hasOwnProperty.call(data, "timeoutUntil")) {
    const timeoutUntil = data.timeoutUntil === null ? null : Number(data.timeoutUntil || 0);
    update.timeoutUntil = Number.isFinite(timeoutUntil) ? timeoutUntil : null;
  }
  if (Object.prototype.hasOwnProperty.call(data, "canGenerateGuests")) update.canGenerateGuests = !!data.canGenerateGuests;
  if (Object.prototype.hasOwnProperty.call(data, "canRequestRenter")) update.canRequestRenter = !!data.canRequestRenter;
  if (Object.prototype.hasOwnProperty.call(data, "canUseIdBadge")) update.canUseIdBadge = !!data.canUseIdBadge;
  if (Object.prototype.hasOwnProperty.call(data, "leaseStart")) update.leaseStart = toText(data.leaseStart, 32) || null;
  if (Object.prototype.hasOwnProperty.call(data, "leaseEnd")) update.leaseEnd = toText(data.leaseEnd, 32) || null;
  if (Object.prototype.hasOwnProperty.call(data, "gate")) update.gate = toText(data.gate, 64) || null;
  if (Object.prototype.hasOwnProperty.call(data, "photoUrl")) update.photoUrl = toText(data.photoUrl, 2000) || "";

  if (update.status !== "timeout") update.timeoutUntil = null;
  if (update.role && update.role !== "renter") {
    update.leaseStart = null;
    update.leaseEnd = null;
  }

  await db.collection("users").doc(uid).set(update, { merge: true });
  await syncUserClaims(uid, update);
  return { ok: true };
});

exports.deleteUserProfile = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);

  const uid = toText(request.data && request.data.uid, 128);
  const deleteAuthUser = !!(request.data && request.data.deleteAuthUser);
  assertOrThrow(uid.length > 0, "invalid-argument", "uid is required.");

  await db.collection("users").doc(uid).delete();
  if (deleteAuthUser) {
    try {
      await auth.deleteUser(uid);
    } catch (err) {
      logger.warn("deleteUserProfile auth delete warning", { uid, message: err.message || String(err) });
    }
  }
  return { ok: true };
});

exports.approveRenterRequest = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);

  const data = request.data || {};
  const requestId = toText(data.requestId, 128);
  const decision = toText(data.decision, 24);
  assertOrThrow(requestId.length > 0, "invalid-argument", "requestId is required.");
  assertOrThrow(decision === "approved" || decision === "rejected", "invalid-argument", "decision must be approved or rejected.");

  const reqRef = db.collection("renterRequests").doc(requestId);
  await reqRef.set({ status: decision, reviewedAt: Date.now(), reviewedBy: caller.uid }, { merge: true });

  const createProfile = data.createProfile && typeof data.createProfile === "object" ? data.createProfile : null;
  if (decision === "approved" && createProfile && createProfile.uid) {
    const uid = toText(createProfile.uid, 128);
    const profile = {
      name: toText(createProfile.name, 120),
      email: toText(createProfile.email, 190).toLowerCase(),
      unitid: toText(createProfile.unitid, 120),
      role: "renter",
      status: "active",
      canGenerateGuests: false,
      canUseIdBadge: true,
      leaseStart: toText(createProfile.leaseStart, 32) || null,
      leaseEnd: toText(createProfile.leaseEnd, 32) || null,
    };
    await db.collection("users").doc(uid).set(profile, { merge: true });
    await syncUserClaims(uid, { role: "renter" });
  }

  return { ok: true, decision };
});

exports.sendPasswordResetLink = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, ADMIN_ROLES);

  const email = toText(request.data && request.data.email, 190).toLowerCase();
  assertOrThrow(email.includes("@"), "invalid-argument", "Valid email is required.");
  const link = await auth.generatePasswordResetLink(email);
  return { ok: true, link };
});

exports.resolveScan = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, SECURITY_ROLES);
  const qrText = request.data && request.data.qrText;
  return resolveScanInternal(qrText);
});

exports.finalizeScanDecision = onCall(async (request) => {
  const caller = await getCaller(request);
  assertRole(caller, SECURITY_ROLES);

  const data = request.data || {};
  const qrText = toText(data.qrText, 1000);
  const decision = toText(data.decision, 30);
  const identityChecked = !!data.identityChecked;
  const gate = toText(data.gate || caller.profile.gate || "Unknown", 80);

  assertOrThrow(qrText.length > 0, "invalid-argument", "qrText is required.");
  assertOrThrow(decision === "Access Granted" || decision === "Access Denied", "invalid-argument", "Invalid decision.");

  const resolved = await resolveScanInternal(qrText);
  if (decision === "Access Granted") {
    assertOrThrow(resolved.canGrant, "failed-precondition", resolved.validationMessage || "This QR cannot be granted.");
  }

  const logPayload = {
    qrId: resolved.qrTextNormalized,
    guestQrId: resolved.guestQrId || "",
    result: decision,
    qrType: resolved.qrType || "unknown",
    ownerName: resolved.ownerName || "",
    ownerUid: resolved.ownerUid || "",
    identityChecked,
    vehicleId: resolved.vehicleId || "",
    passType: resolved.passType || "",
    time: Date.now(),
    validatedBy: caller.uid,
    validatedByName: toText(caller.profile.name || "", 120),
    unitId: resolved.unitId || "",
    gate,
  };

  if (decision === "Access Granted" && resolved.qrType === "guest" && resolved.guestDocId) {
    const guestRef = db.collection("guestQRCodes").doc(resolved.guestDocId);
    const logRef = db.collection("accessLogs").doc();
    await db.runTransaction(async (tx) => {
      const guestSnap = await tx.get(guestRef);
      assertOrThrow(guestSnap.exists, "not-found", "Guest pass not found.");
      const guest = guestSnap.data() || {};
      assertOrThrow(!guest.usedAt, "failed-precondition", "Guest pass already used.");
      tx.set(logRef, logPayload);
      tx.set(
        guestRef,
        {
          usedAt: Date.now(),
          usedBy: caller.uid,
          usedGate: gate,
        },
        { merge: true }
      );
    });
    return { ok: true, result: decision };
  }

  await db.collection("accessLogs").add(logPayload);
  return { ok: true, result: decision };
});

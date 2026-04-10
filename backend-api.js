(() => {
  const cache = {};

  function hasFirebaseFunctions() {
    return typeof firebase !== "undefined" && typeof firebase.functions === "function";
  }

  function getCallable(name) {
    if (!cache[name]) cache[name] = firebase.functions().httpsCallable(name);
    return cache[name];
  }

  async function call(name, payload) {
    if (!hasFirebaseFunctions()) {
      throw new Error("Firebase Functions SDK is unavailable.");
    }
    const fn = getCallable(name);
    const res = await fn(payload || {});
    return (res && res.data) || {};
  }

  function messageFromError(err) {
    if (!err) return "Unknown error";
    if (typeof err.message === "string" && err.message) return err.message;
    if (err.details && typeof err.details === "string") return err.details;
    return String(err);
  }

  async function callWithFallback(name, payload, fallback) {
    try {
      return await call(name, payload);
    } catch (err) {
      if (typeof fallback === "function") return fallback(err);
      throw err;
    }
  }

  window.SmartGateAPI = {
    hasFirebaseFunctions,
    call,
    callWithFallback,
    messageFromError,

    createResidentBadge(payload) {
      return call("createResidentBadge", payload);
    },
    createGuestPass(payload) {
      return call("createGuestPass", payload);
    },
    createRenterRequest(payload) {
      return call("createRenterRequest", payload);
    },
    voteCommunityNews(payload) {
      return call("voteCommunityNews", payload);
    },
    resolveScan(payload) {
      return call("resolveScan", payload);
    },
    finalizeScanDecision(payload) {
      return call("finalizeScanDecision", payload);
    },
    postCommunityNews(payload) {
      return call("postCommunityNews", payload);
    },
    deleteCommunityNews(payload) {
      return call("deleteCommunityNews", payload);
    },
    upsertUserProfile(payload) {
      return call("upsertUserProfile", payload);
    },
    deleteUserProfile(payload) {
      return call("deleteUserProfile", payload);
    },
    approveRenterRequest(payload) {
      return call("approveRenterRequest", payload);
    },
    sendPasswordResetLink(payload) {
      return call("sendPasswordResetLink", payload);
    },
  };
})();

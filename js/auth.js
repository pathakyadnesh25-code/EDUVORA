"use strict";

/* EDUVORA authentication compatibility entry point.
   Authentication is implemented by supabase-client.js and exposed as
   window.EDUVORA_AUTH. This file exists because page templates load auth.js. */
(function () {
  const expose = () => {
    const auth = window.EDUVORA_AUTH;
    if (!auth) return false;
    window.EDUVORA = window.EDUVORA || {};
    window.EDUVORA.auth = auth;
    return true;
  };

  if (expose()) return;
  document.addEventListener("eduvora:authready", expose, { once: true });
  document.addEventListener("DOMContentLoaded", expose, { once: true });
})();
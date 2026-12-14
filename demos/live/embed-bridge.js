// Loaded ONLY by /demos/live/embed (the copy of the live demo that /one puts in an iframe). Classic script, no dependencies.
// The demo (assets/app.js, untouched) sends visitors to the sign-up page with window.location.assign(). Inside the iframe that would
// load the sign-up page in the frame; this makes any navigation of the frame to ANOTHER origin happen in the top window instead.
// Needs the Navigation API (Chromium, Safari 26+, Firefox 147+); elsewhere the frame navigates itself (graceful degradation, see PROPOSAL-v2).
(function () {
  if (window.top === window || !window.navigation || !window.navigation.addEventListener) return;
  window.navigation.addEventListener("navigate", function (e) {
    try {
      var u = new URL(e.destination.url);
      if (u.origin === location.origin || !/^https?:$/.test(u.protocol) || !e.cancelable) return;
      e.preventDefault();
      window.top.location.assign(u.href);
    } catch (err) { /* leave the navigation alone */ }
  });
})();

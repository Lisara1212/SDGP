/* AuraBlend chatbot (Botpress webchat). Loaded on every page. */
(function () {
  var HOST = "https://vdk-viber-runtime-prod.bot.botpress.host";
  var BOT = "5ae476ab-5e55-48bf-9748-8ec971904abc";
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = HOST + "/edge/webchat.css";
  document.head.appendChild(css);
  var js = document.createElement("script");
  js.src = HOST + "/edge/webchat.js";
  js.onload = function () {
    fetch(HOST + "/edge/bots/" + BOT + "/config")
      .then(function (r) { return r.json(); })
      .then(function (c) {
        window.VdkEdgeWebchat.mount(Object.assign({}, c.webchat, { mode: "bubble", baseUrl: HOST, botId: BOT }));
      })
      .catch(function () { /* chat is optional; ignore network errors */ });
  };
  document.body.appendChild(js);
})();

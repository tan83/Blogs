import React from "react"

import ReactDOM from "react-dom/client"

import App from "./App"

import "./index.css"

if (
  !window.location.hash &&
  /^\/admin(?:\/|$)/.test(window.location.pathname)
) {
  window.location.replace(
    `/#${window.location.pathname}${window.location.search}`,
  )
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

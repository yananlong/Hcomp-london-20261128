import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./glance.css";

// No StrictMode: it double-runs effects, which would open the camera twice.
createRoot(document.getElementById("root")).render(<App />);

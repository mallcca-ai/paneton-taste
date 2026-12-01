"use client";

import { useEffect, useState } from "react";

type Tema = "light" | "dark";

export default function ThemeToggle() {
  const [tema, setTema] = useState<Tema>("light");

  useEffect(() => {
    setTema(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function alternar() {
    const siguiente: Tema = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = siguiente;
    try {
      localStorage.setItem("paneton-taste:tema", siguiente);
    } catch {
      /* almacenamiento no disponible */
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", siguiente === "dark" ? "#101612" : "#F4EEE2");
    setTema(siguiente);
  }

  const oscuro = tema === "dark";
  return (
    <button type="button" className="theme-toggle" onClick={alternar} aria-label="Cambiar modo claro/oscuro">
      <span aria-hidden="true" className="theme-icon">
        {oscuro ? "☼" : "☾"}
      </span>
      <span>{oscuro ? "Claro" : "Oscuro"}</span>
    </button>
  );
}

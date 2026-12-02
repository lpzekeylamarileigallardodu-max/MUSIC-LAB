import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import SearchCard from "./components/SearchCard";
import AuthModal, { type AuthTab } from "./components/AuthModal";
import Ajustes, { ZOOM, type TamanoLetra } from "./components/Ajustes";
import PanelAdmin from "./components/admin/PanelAdmin";
import PanelEstudiante from "./components/estudiante/PanelEstudiante";
import PanelDocente from "./components/docente/PanelDocente";
import { cerrarSesionServidor, esAdministrativo, esDocente, esEstudiante, obtenerSesion, type Sesion } from "./api";

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    return;
  }
}

function tokenDeLaUrl(): string | null {
  return new URLSearchParams(window.location.search).get("token");
}

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">(leer("tema") === "dark" ? "dark" : "light");
  const [tamano, setTamano] = useState<TamanoLetra>((leer("tamano-letra") as TamanoLetra) ?? "normal");
  const [token] = useState<string | null>(tokenDeLaUrl);
  const [authOpen, setAuthOpen] = useState(token !== null);
  const [authTab, setAuthTab] = useState<AuthTab>(token !== null ? "restablecer" : "login");
  const [motivo, setMotivo] = useState<string | undefined>(undefined);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [ajustesOpen, setAjustesOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    guardar("tema", theme);
  }, [theme]);

  useEffect(() => {
    const zoom = ZOOM[tamano] ?? 1;
    const raiz = document.getElementById("root");
    if (raiz) raiz.style.zoom = zoom === 1 ? "" : String(zoom);
    guardar("tamano-letra", tamano);
  }, [tamano]);

  useEffect(() => {
    if (token) window.history.replaceState(null, "", window.location.pathname);
    else obtenerSesion().then(setSesion);
  }, []);

  const abrirLogin = () => {
    setMotivo(undefined);
    setAuthTab("login");
    setAuthOpen(true);
  };

  const pedirRegistro = (texto: string) => {
    setSesion(null);
    setMotivo(texto);
    setAuthTab("register");
    setAuthOpen(true);
  };

  const alIniciarSesion = (nueva: Sesion) => {
    setSesion(nueva);
    setAuthOpen(false);
  };

  const cerrarSesion = async () => {
    await cerrarSesionServidor();
    setAjustesOpen(false);
    setSesion(null);
  };

  const expiro = () => {
    setAjustesOpen(false);
    setSesion(null);
  };

  const barra = (
    <Navbar
      theme={theme}
      sesion={sesion}
      modoPanel={sesion !== null}
      onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
      onLogin={abrirLogin}
      onLogout={cerrarSesion}
      onAjustes={() => setAjustesOpen(true)}
    />
  );

  const ajustes = sesion && ajustesOpen && (
    <Ajustes
      sesion={sesion}
      theme={theme}
      tamano={tamano}
      onTheme={setTheme}
      onTamano={setTamano}
      onCerrar={() => setAjustesOpen(false)}
      onExpira={expiro}
    />
  );

  if (sesion && esAdministrativo(sesion)) {
    return (
      <>
        {barra}
        <PanelAdmin sesion={sesion} onSesionExpirada={expiro} />
        {ajustes}
      </>
    );
  }

  if (sesion && esEstudiante(sesion)) {
    return (
      <>
        {barra}
        <PanelEstudiante sesion={sesion} onSesionExpirada={expiro} />
        {ajustes}
      </>
    );
  }

  if (sesion && esDocente(sesion)) {
    return (
      <>
        {barra}
        <PanelDocente sesion={sesion} onSesionExpirada={expiro} />
        {ajustes}
      </>
    );
  }

  return (
    <>
      {barra}
      <Hero />
      <SearchCard sesion={sesion} authAbierto={authOpen} onRequiereAuth={pedirRegistro} />
      {ajustes}
      <AuthModal
        open={authOpen}
        tab={authTab}
        motivo={motivo}
        token={token}
        onTabChange={setAuthTab}
        onClose={() => setAuthOpen(false)}
        onLoginSuccess={alIniciarSesion}
      />
    </>
  );
}

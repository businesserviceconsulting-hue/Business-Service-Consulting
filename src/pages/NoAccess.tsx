import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "./landing/hooks";
import { ROLE_LABEL } from "../admin/shared";
import "./landing/landing.css";
import "../admin/admin.css";

export default function NoAccess() {
  useTheme();
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await signOut().catch(() => undefined);
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="bsc adm" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <div className="adm-login-card adm-enter" style={{ textAlign: "center", justifyItems: "center", width: "min(440px, 100%)" }}>
        <span className="adm-avatar" style={{ width: 64, height: 64, borderRadius: 18 }}>
          <ShieldAlert size={28} />
        </span>
        <div>
          <p className="t-eyebrow is-accent" style={{ margin: 0 }}>Acesso restrito</p>
          <h2>Sem permissão</h2>
          <p className="t-small" style={{ margin: 0 }}>
            {profile
              ? "O seu perfil não tem acesso a esta secção do painel."
              : "A sua conta ainda não foi activada. Peça a um administrador da BSC para a activar em Equipa e acessos."}
          </p>
        </div>
        {user && (
          <div className="adm-note" style={{ width: "100%", textAlign: "left" }}>
            <p className="t-eyebrow" style={{ margin: "0 0 6px" }}>Sessão actual</p>
            <p>{user.email}</p>
            {profile && <p className="t-small" style={{ margin: "4px 0 0" }}>Perfil: {ROLE_LABEL[profile.role]}</p>}
          </div>
        )}
        <div className="adm-quick" style={{ justifyContent: "center" }}>
          {profile && (
            <Link to="/admin" className="adm-btn">
              <ArrowLeft /> Voltar ao painel
            </Link>
          )}
          {user ? (
            <button className="adm-btn is-danger" onClick={logout}>
              <LogOut /> Terminar sessão
            </button>
          ) : (
            <Link to="/admin/login" className="adm-btn is-primary">Entrar</Link>
          )}
        </div>
      </div>
    </div>
  );
}

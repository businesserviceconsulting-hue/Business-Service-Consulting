import { Navigate, useLocation } from "react-router-dom";
import { useAuth, type UserRole, type Permission } from "../contexts/AuthContext";
import AppSplash from "./AppSplash";

interface ProtectedRouteProps {
  children: React.ReactNode;

  /** Se definido, exige que o utilizador tenha um destes roles */
  roles?: UserRole[];

  /** Se definido, exige uma permissão específica */
  permission?: Permission;

  /** Rota para onde redireccionar se não autenticado */
  redirectTo?: string;

  /** Rota para onde redireccionar se autenticado mas sem permissão */
  forbiddenRedirect?: string;
}

export default function ProtectedRoute({
  children,
  roles,
  permission,
  redirectTo = "/admin/login",
  forbiddenRedirect = "/admin/no-access",
}: ProtectedRouteProps) {
  const { user, profile, loading, hasRole, can } = useAuth();
  const location = useLocation();

  /* -------------------------------------------------------
     1. Ainda a carregar
  ------------------------------------------------------- */

  if (loading) {
    return <AppSplash label="A validar sessão…" />;
  }

  /* -------------------------------------------------------
     2. Não autenticado
  ------------------------------------------------------- */

  if (!user) {
    return (
      <Navigate
        to={redirectTo}
        replace
        state={{ from: location }}
      />
    );
  }

  /* -------------------------------------------------------
     3. Autenticado mas sem role válido
  ------------------------------------------------------- */

  if (!profile) {
    return <Navigate to={forbiddenRedirect} replace />;
  }

  /* -------------------------------------------------------
     4. Verificação de role
  ------------------------------------------------------- */

  if (roles && roles.length > 0 && !hasRole(roles)) {
    return <Navigate to={forbiddenRedirect} replace />;
  }

  /* -------------------------------------------------------
     5. Verificação de permissão
  ------------------------------------------------------- */

  if (permission && !can(permission)) {
    return <Navigate to={forbiddenRedirect} replace />;
  }

  /* -------------------------------------------------------
     6. Autorizado
  ------------------------------------------------------- */

  return <>{children}</>;
}
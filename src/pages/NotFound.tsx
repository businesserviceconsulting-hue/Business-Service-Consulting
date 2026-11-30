import { Link } from "react-router-dom";
import { ArrowRight, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#070b12] text-white flex items-center justify-center p-6 relative overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-orange-500/10 blur-[140px]" />
        <div className="absolute bottom-0 -left-40 w-[450px] h-[450px] rounded-full bg-purple-500/5 blur-[140px]" />
      </div>

      <div className="relative max-w-lg w-full text-center space-y-8">

        <div className="font-coolvetica text-8xl md:text-9xl text-orange-500 leading-none">
          404
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Página não encontrada
          </h1>
          <p className="text-sm text-white/40 leading-relaxed max-w-sm mx-auto">
            O endereço que procura não existe ou foi movido.
            Volte ao início para continuar.
          </p>
        </div>

        <div className="flex gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium transition shadow-lg shadow-orange-950/20"
          >
            <Home size={16} />
            Voltar ao início
          </Link>

          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-white/70 text-sm font-medium transition"
          >
            Portal Executivo
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
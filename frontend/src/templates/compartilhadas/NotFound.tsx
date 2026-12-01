import { Link } from "react-router-dom";
import { ArrowLeft, House, Search } from "lucide-react";

export default function NotFound() {
  return (
    <main className="bg-bg-secondary text-text flex min-h-screen items-center justify-center p-6">
      <section className="flex w-full max-w-lg flex-col items-center text-center">
        {/* Ícone */}
        <div className="border-border bg-bg-secondary mb-8 flex h-20 w-20 items-center justify-center rounded-2xl border shadow-sm">
          <Search size={32} className="text-text-muted" />
        </div>

        {/* Código */}
        <h1 className="text-text text-8xl font-bold tracking-tight">
          404
        </h1>

        {/* Mensagem */}
        <h2 className="mt-4 text-2xl font-bold">
          Página não encontrada
        </h2>

        <p className="text-text-muted mt-3 max-w-sm text-sm leading-6">
          Parece que você tentou acessar uma página que não existe,
          foi removida ou está temporariamente indisponível.
        </p>

        {/* Ações */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => window.history.back()}
            className="border-border bg-bg-secondary text-text hover:bg-secondary flex items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium transition-colors"
          >
            <ArrowLeft size={18} />
            Voltar
          </button>

          <Link
            to="/"
            className="bg-primary text-white hover:bg-primary-hover flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-medium no-underline transition-colors"
          >
            <House size={18} />
            Página inicial
          </Link>
        </div>

        {/* Informação complementar */}
        <span className="text-text-muted mt-12 text-xs">
          Erro 404 · Página não encontrada
        </span>
      </section>
    </main>
  );
}
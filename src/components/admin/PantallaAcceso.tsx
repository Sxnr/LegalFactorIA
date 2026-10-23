// Puerta de entrada del panel admin (contrato §3): el Oficial ingresa su token
// a mano; se guarda en sessionStorage (clave `admin_token`) y viaja únicamente
// en el header X-Admin-Token. Nunca existe una variable VITE_* con el valor.

import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { guardarTokenAdmin } from '@/lib/api';
import logo from '@/assets/logo.png';

interface Props {
  /** Rechazo del servidor (401), si lo hubo; vacío en el primer ingreso. */
  mensajeError?: string;
  /** Se dispara tras guardar el token: el panel re-valida contra la API. */
  onAcceso: () => void;
}

// Foco con identidad de marca: --ring (cobre #b8683a, 4.1:1 sobre papel) reemplaza
// al anillo gris sin perder sobriedad.
const CLASE_INPUT =
  'h-9 w-full rounded-2xl border border-stone-300 bg-stone-50 px-3 font-mono text-sm text-stone-900 outline-none transition-[border-color,box-shadow] placeholder:text-stone-400 focus:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';

export function PantallaAcceso({ mensajeError, onAcceso }: Props) {
  const [token, setToken] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valor = token.trim();
    if (!valor) {
      setErrorLocal('Ingresa el token del oficial para continuar.');
      return;
    }
    guardarTokenAdmin(valor);
    setToken('');
    setErrorLocal(null);
    onAcceso();
  }

  return (
    <section
      aria-labelledby="titulo-acceso"
      className="mx-auto max-w-md border border-stone-300 border-l-4 border-l-stone-900 bg-white p-6 shadow-sm"
    >
      {/* El logo sobre la hoja blanca no necesita marco: su fondo es blanco. */}
      <div className="flex items-center gap-3">
        <img
          src={logo}
          alt=""
          aria-hidden="true"
          className="size-10 shrink-0 object-contain"
        />
        <span className="leading-tight">
          <span className="block text-sm font-semibold text-stone-900">
            LegalFactorIA
          </span>
          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500">
            Gestión de solicitudes ARCO+
          </span>
        </span>
      </div>

      <Separator className="mt-4 bg-stone-300" />

      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500">
        Control de acceso
      </p>
      <h2
        id="titulo-acceso"
        className="mt-1 flex items-center gap-2 font-heading text-lg font-semibold text-stone-900"
      >
        <KeyRound aria-hidden="true" className="size-4 text-brand-terracotta" />
        Panel del oficial de cumplimiento
      </h2>
      <p className="mt-2 text-sm text-stone-600">
        Ingresa el token administrativo. Se guarda solo en esta pestaña.
      </p>

      {mensajeError ? (
        <p
          role="alert"
          className="mt-3 border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {mensajeError}
        </p>
      ) : null}
      {errorLocal && (
        <p
          role="alert"
          className="mt-3 border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {errorLocal}
        </p>
      )}

      <form onSubmit={enviar} className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <Label
            htmlFor="token-admin"
            className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500"
          >
            Token del oficial
          </Label>
          <input
            id="token-admin"
            type="password"
            value={token}
            onChange={(evento) => setToken(evento.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="••••••••••••"
            className={CLASE_INPUT}
          />
        </div>
        <Button
          type="submit"
          className="h-9 w-full border-stone-900 bg-stone-900 text-white hover:bg-stone-700"
        >
          Ingresar a la bandeja
        </Button>
      </form>
    </section>
  );
}

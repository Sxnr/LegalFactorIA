// Bandeja de expedientes: la tabla es el escenario del triaje IA y de la firma humana.
// Encabezados mono como formulario oficial; una fila por solicitud, expandible.

import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SolicitudRow } from './SolicitudRow';
import type { Estado, Solicitud } from '@/lib/types';

interface Props {
  solicitudes: Solicitud[];
  enAccion: string | null;
  onCambio: (id: string, estado: Estado, borrador?: string) => void;
  filtrada: boolean; // hay un filtro activo: el vacío se explica distinto
  onVerTodas: () => void;
}

const CLASE_CABECERA =
  'font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500';

export function SolicitudTable({
  solicitudes,
  enAccion,
  onCambio,
  filtrada,
  onVerTodas,
}: Props) {
  return (
    <Card className="border border-stone-300 bg-white shadow-sm">
      <CardHeader className="border-b border-stone-300">
        <CardTitle className="font-mono text-xs uppercase tracking-[0.15em] text-stone-900">
          Bandeja de expedientes
        </CardTitle>
        <CardDescription className="text-stone-500">
          Primero el plazo y el triaje IA; el expediente se abre bajo demanda.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <Table className="max-md:block">
          <TableHeader className="bg-stone-50 max-md:hidden">
            <TableRow className="border-stone-300 hover:bg-stone-50">
              <TableHead className={`w-[150px] ${CLASE_CABECERA}`}>Folio · plazo</TableHead>
              <TableHead className={`w-[130px] ${CLASE_CABECERA}`}>Derecho</TableHead>
              <TableHead className={`w-[250px] ${CLASE_CABECERA}`}>
                Urgencia · por qué
              </TableHead>
              <TableHead className={CLASE_CABECERA}>Triaje IA</TableHead>
              <TableHead className={`w-[250px] ${CLASE_CABECERA}`}>Acción humana</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="max-md:block">
            {solicitudes.map((solicitud) => (
              <SolicitudRow
                key={solicitud.id}
                solicitud={solicitud}
                enCurso={enAccion === solicitud.id}
                bloqueado={enAccion !== null}
                onCambio={onCambio}
              />
            ))}
          </TableBody>
        </Table>

        {solicitudes.length === 0 && filtrada && (
          <p className="border-t border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
            Ninguna solicitud cumple este filtro.{' '}
            <button
              type="button"
              onClick={onVerTodas}
              className="foco-marca font-medium text-stone-900 underline underline-offset-4 hover:no-underline"
            >
              Ver todas
            </button>
          </p>
        )}
        {solicitudes.length === 0 && !filtrada && (
          <p className="border-t border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
            La bandeja está vacía.{' '}
            <Link
              to="/"
              className="foco-marca font-medium text-stone-900 underline underline-offset-4 hover:no-underline"
            >
              Registra una solicitud
            </Link>{' '}
            desde el formulario ciudadano.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

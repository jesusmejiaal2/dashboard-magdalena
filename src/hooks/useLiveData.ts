import { useCallback, useEffect, useRef, useState } from 'react';
import { ProjectData } from '../types';
import { data as staticData, parseCsvText } from '../data';
import { priorizados as staticPriorizados, macroGroups as staticMacroGroups, buildPriorizados, Priorizado, MacroGroup } from '../data/priorizados';
import { SHEET_CONSOLIDADO_URL, SHEET_PRIORIZADOS_URL, SYNC_INTERVAL_MINUTES } from '../config';

export type SyncStatus = 'local' | 'loading' | 'live' | 'error';

/**
 * Sincroniza el dashboard con las hojas de Google Sheets configuradas en
 * src/config.ts. Si no hay URLs configuradas, o si el fetch falla (por
 * ejemplo sin internet, o la hoja aún no es pública), se usan siempre los
 * datos locales embebidos en el código — el dashboard nunca se rompe.
 */
export function useLiveData() {
  const [rows, setRows] = useState<ProjectData[]>(staticData);
  const [priorizados, setPriorizados] = useState<Priorizado[]>(staticPriorizados);
  const [macroGroups, setMacroGroups] = useState<MacroGroup[]>(staticMacroGroups);
  const [status, setStatus] = useState<SyncStatus>(
    SHEET_CONSOLIDADO_URL || SHEET_PRIORIZADOS_URL ? 'loading' : 'local'
  );
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (!SHEET_CONSOLIDADO_URL && !SHEET_PRIORIZADOS_URL) {
      setStatus('local');
      return;
    }
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    try {
      const bust = `cb=${Date.now()}`;
      const withBust = (url: string) => url + (url.includes('?') ? '&' : '?') + bust;

      if (SHEET_CONSOLIDADO_URL) {
        const res = await fetch(withBust(SHEET_CONSOLIDADO_URL));
        if (!res.ok) throw new Error(`Consolidado: HTTP ${res.status}`);
        const text = await res.text();
        setRows(parseCsvText(text));
      }
      if (SHEET_PRIORIZADOS_URL) {
        const res = await fetch(withBust(SHEET_PRIORIZADOS_URL));
        if (!res.ok) throw new Error(`Priorizados: HTTP ${res.status}`);
        const text = await res.text();
        const built = buildPriorizados(text);
        setPriorizados(built.priorizados);
        setMacroGroups(built.macroGroups);
      }
      setStatus('live');
      setErrorMsg('');
      setLastSync(new Date());
    } catch (e: any) {
      console.error('Error sincronizando Google Sheets:', e);
      setStatus('error');
      setErrorMsg(e?.message || 'Error de conexión');
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    refresh();
    if (!SHEET_CONSOLIDADO_URL && !SHEET_PRIORIZADOS_URL) return;
    const id = setInterval(refresh, Math.max(1, SYNC_INTERVAL_MINUTES) * 60 * 1000);
    return () => clearInterval(id);
  }, [refresh]);

  return { rows, priorizados, macroGroups, status, lastSync, errorMsg, refresh };
}

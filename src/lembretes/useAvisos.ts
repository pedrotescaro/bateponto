import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { acertaAvisos, guardaQuer, lePermissao, lePrecisao, leQuer, pedePermissao, pedePrecisao, type Permissao, TEM_AVISO } from '@/dados/avisos';
import type { Respostas } from '@/dominio/abertura';
import { filaDeAvisos, type Quer } from '@/dominio/avisos';
import { diaOuNovo, situacao } from '@/dominio/dia';
import type { Diario } from '@/hoje/useDiario';

type Estado = { quer: Quer | null; permissao: Permissao };

/** Mantém os avisos do celular iguais ao que está no caderno. */
export function useAvisos({ d, r }: { d: Diario; r: Respostas }) {
  const { caderno, dias, dia, metas, hoje } = d;
  /** Nulo até ler o que a pessoa escolheu. */
  const [e, setE] = useState<Estado | null>(null);
  /** Cada volta pro app anda a fila mais uns dias. */
  const [volta, setVolta] = useState(0);
  const [exato, setExato] = useState(false);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!TEM_AVISO) return;
    let vivo = true;
    void Promise.all([leQuer(), lePermissao().catch((): Permissao => 'falta')]).then(([quer, permissao]) => vivo && setE({ quer, permissao }));
    // Quem foi nos ajustes liberar volta por aqui.
    const ouvinte = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      void lePermissao().then((permissao) => setE((a) => a && { ...a, permissao }), () => {});
      setVolta((v) => v + 1);
    });
    return () => {
      vivo = false;
      ouvinte.remove();
    };
  }, []);

  useEffect(() => {
    if (!TEM_AVISO) return;
    let vivo = true;
    void lePrecisao().then((ok) => vivo && setExato(ok), () => {});
    return () => { vivo = false; };
  }, [volta]);

  const bateuHoje = situacao(dia) === 'batido';
  useEffect(() => {
    if (!TEM_AVISO || !e || !caderno) return;
    const espera = setTimeout(() => {
      const fila = e.permissao === 'sim' ? filaDeAvisos({ quer: e.quer, lembretes: caderno.lembretes, resolvidas: caderno.resolvidas, estudo: { hora: r.hora, metaDe: (x) => diaOuNovo(dias, x, metas).meta, bateuHoje, blocos: caderno.blocos }, hoje, agora: Date.now() }) : [];
      acertaAvisos(fila, exato).then(
        () => setFalhou(false),
        () => setFalhou(true),
      );
    }, 300);
    return () => clearTimeout(espera);
  }, [e, caderno, dias, metas, bateuHoje, hoje, r.hora, volta, exato]);

  /** Devolve `erro` quando a pergunta nem chegou a ser feita. Isso não é a pessoa dizendo não. */
  const escolhe = useCallback(async (quer: Quer): Promise<Permissao | 'erro'> => {
    try {
      await guardaQuer(quer);
    } catch {
      return 'erro';
    }
    setE((a) => ({ quer, permissao: a?.permissao ?? 'falta' }));
    if (quer === 'nada') return 'falta';
    const permissao = await pedePermissao().catch(() => 'erro' as const);
    if (permissao !== 'erro') setE({ quer, permissao });
    return permissao;
  }, []);

  const quer = e?.quer ?? null;
  return {
    tem: TEM_AVISO,
    exato,
    permiteExato: async () => setExato(await pedePrecisao()),
    quer,
    permissao: e?.permissao ?? 'falta',
    /** Vai tocar mesmo. */
    ligado: !!quer && quer !== 'nada' && e?.permissao === 'sim',
    /** A pessoa quer, mas o celular não deixa. */
    barrado: !!quer && quer !== 'nada' && e?.permissao !== 'sim',
    /** Só os ajustes do celular resolvem. Fora isso, ainda dá pra perguntar de novo. */
    soNosAjustes: e?.permissao === 'bloqueada',
    /** O primeiro lembrete com hora é a deixa pra perguntar. */
    nuncaPerguntou: TEM_AVISO && !!e && quer === null,
    falhou,
    tentaDeNovo: () => setVolta((v) => v + 1),
    escolhe,
  };
}
export type Avisos = ReturnType<typeof useAvisos>;

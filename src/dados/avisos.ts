import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
  addNotificationResponseReceivedListener,
  cancelScheduledNotificationAsync,
  clearLastNotificationResponse,
  dismissNotificationAsync,
  getAllScheduledNotificationsAsync,
  getLastNotificationResponse,
  getExactAlarmPermissionsAsync,
  requestExactAlarmPermissionsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationCategoryAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
  type NotificationResponse,
} from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { Linking, Platform } from 'react-native';
import { z } from 'zod';

import { type Aviso, marcaDoAviso, mudancas, type Quer } from '@/dominio/avisos';

/** `falta` ainda dá pra pedir. `bloqueada` só muda nos ajustes do celular. */
export type Permissao = 'sim' | 'falta' | 'bloqueada';
/** A pessoa tocou no aviso, ou no "Já fiz" dele. */
export type Toque = { tipo: Aviso['tipo']; alvo: string; dia: string; jaFiz: boolean };

const CHAVE = 'avisos';
const JA_FIZ = 'ja_fiz';
const CANAL = { lembrete: 'lembretes', estudo: 'estudo' } as const;
const Dados = z.object({ tipo: z.enum(['lembrete', 'estudo']), alvo: z.string(), dia: z.string() });

// Com o app aberto o aviso aparece igual.
setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export async function leQuer(): Promise<Quer | null> {
  const q = await Storage.getItem(CHAVE).catch(() => null);
  return q === 'lembretes' || q === 'tudo' || q === 'nada' ? q : null;
}
export const guardaQuer = (q: Quer) => Storage.setItem(CHAVE, q);

const traduz = (p: NotificationPermissionsStatus): Permissao => (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL ? 'sim' : p.status === 'undetermined' || p.canAskAgain ? 'falta' : 'bloqueada');
export const lePermissao = async () => traduz(await getPermissionsAsync());

/** O canal vem antes da pergunta: em Android mais antigo, sem ele ela não aparece. */
async function prepara() {
  const canais = new Set<Aviso['tipo']>();
  if (Platform.OS === 'android') {
    // O Expo Go 58.0.7 quebra em qualquer chamada de canal. Sem canal o aviso sai pelo reserva da biblioteca, então isso não pode impedir o resto.
    const [lembrete, estudo] = await Promise.allSettled([
      setNotificationChannelAsync(CANAL.lembrete, { name: 'Lembretes', importance: AndroidImportance.HIGH }),
      setNotificationChannelAsync(CANAL.estudo, { name: 'Hora de estudar', importance: AndroidImportance.DEFAULT }),
    ]);
    if (lembrete.status === 'fulfilled' && lembrete.value) canais.add('lembrete');
    if (estudo.status === 'fulfilled' && estudo.value) canais.add('estudo');
  }
  const categoria = await setNotificationCategoryAsync(CANAL.lembrete, [{ identifier: JA_FIZ, buttonTitle: 'Já fiz', options: { opensAppToForeground: true } }]).catch(() => null);
  return { canais, categoria };
}

/** A pergunta do sistema. O celular só deixa fazer uma ou duas vezes. */
export async function pedePermissao(): Promise<Permissao> {
  await prepara();
  return traduz(await requestPermissionsAsync());
}
export const abreAjustes = () => Linking.openSettings();

export const lePrecisao = async () => Platform.OS !== 'android' || (await getExactAlarmPermissionsAsync()).granted;
export const pedePrecisao = async () => (await requestExactAlarmPermissionsAsync()).granted;

const marca = (a: Aviso, { canais, categoria }: Awaited<ReturnType<typeof prepara>>, exato: boolean) =>
  scheduleNotificationAsync({
    identifier: a.id,
    content: { title: a.titulo, body: a.corpo, sound: true, color: '#E36887', data: { tipo: a.tipo, alvo: a.alvo, dia: a.dia, marca: marcaDoAviso(a), exato }, ...(categoria && a.tipo === 'lembrete' && { categoryIdentifier: CANAL.lembrete }) },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: a.quando, ...(canais.has(a.tipo) && { channelId: CANAL[a.tipo] }) },
  });

let vez: Promise<unknown> = Promise.resolve();
/** Deixa marcado no celular só o que está na fila. Uma vez de cada, senão duas mudanças seguidas se atropelam. */
export function acertaAvisos(fila: readonly Aviso[], exato = false): Promise<void> {
  const esta = vez.then(async () => {
    const marcados = (await getAllScheduledNotificationsAsync()).map((n) => ({ id: n.identifier, marca: !!n.content.data?.exato === exato ? String(n.content.data?.marca ?? '') : '' }));
    const { tira, poe } = mudancas(marcados, fila);
    for (const id of tira) await cancelScheduledNotificationAsync(id);
    if (!poe.length) return;
    const config = await prepara();
    for (const a of poe) await marca(a, config, exato);
  });
  vez = esta.catch(() => {});
  return esta;
}

/** Resolvido no app, o aviso que já tinha chegado sai da barra do celular. */
export const tiraDaBarra = (id: string) => dismissNotificationAsync(id).catch(() => {});

/** Inclui o toque que abriu o app. */
export function ouveToques(f: (t: Toque) => void): () => void {
  const trata = (r: NotificationResponse | null) => {
    const d = Dados.safeParse(r?.notification.request.content.data);
    if (!r || !d.success) return;
    clearLastNotificationResponse();
    // Com botão, o Android deixa o aviso na barra.
    void tiraDaBarra(r.notification.request.identifier);
    f({ ...d.data, jaFiz: r.actionIdentifier === JA_FIZ });
  };
  trata(getLastNotificationResponse());
  const ouvinte = addNotificationResponseReceivedListener(trata);
  return () => ouvinte.remove();
}

export const TEM_AVISO = true;

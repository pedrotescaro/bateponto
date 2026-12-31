import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Aviso } from '@/dominio/avisos';

import { acertaAvisos, ouveToques, pedePermissao, type Toque } from '../avisos';

jest.mock('expo-sqlite/kv-store', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
jest.mock('expo-notifications', () => {
  const marcados = new Map<string, { identifier: string; content: object }>();
  return {
    marcados,
    setNotificationHandler: jest.fn(),
    IosAuthorizationStatus: { PROVISIONAL: 3 },
    AndroidImportance: { HIGH: 6, DEFAULT: 5 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationChannelAsync: jest.fn(),
    setNotificationCategoryAsync: jest.fn(async () => ({})),
    requestPermissionsAsync: jest.fn(),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...marcados.values()]),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => void marcados.delete(id)),
    scheduleNotificationAsync: jest.fn(async (n: { identifier: string; content: object }) => void marcados.set(n.identifier, n)),
    dismissNotificationAsync: jest.fn(async () => {}),
    clearLastNotificationResponse: jest.fn(),
    getLastNotificationResponse: jest.fn(() => null),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  };
});
const falso = Notifications as unknown as { marcados: Map<string, unknown> } & Record<string, jest.Mock>;
const a = (id: string, titulo = 'Remédio'): Aviso => ({ id, tipo: 'lembrete', quando: 1000, titulo, corpo: 'É agora, às 20:00.', alvo: 'x', dia: '2026-12-27' });

beforeEach(() => {
  falso.marcados.clear();
  jest.clearAllMocks();
});

test('marca, troca o que mudou e tira o que saiu, sem mexer no resto', async () => {
  await acertaAvisos([a('1'), a('2')]);
  expect([...falso.marcados.keys()]).toEqual(['1', '2']);
  await acertaAvisos([a('1'), a('2', 'Outro'), a('3')]);
  expect(falso.cancelScheduledNotificationAsync.mock.calls).toEqual([['2']]);
  expect(falso.scheduleNotificationAsync).toHaveBeenCalledTimes(4);
  await acertaAvisos([]);
  expect(falso.marcados.size).toBe(0);
});

test('duas mudanças seguidas não se atropelam, e uma falha não trava a próxima', async () => {
  falso.scheduleNotificationAsync.mockRejectedValueOnce(new Error('cheio'));
  const ruim = acertaAvisos([a('1')]);
  const boa = acertaAvisos([a('2')]);
  await expect(ruim).rejects.toThrow('cheio');
  await boa;
  expect([...falso.marcados.keys()]).toEqual(['2']);
});

test('a resposta do sistema vira uma das três', async () => {
  const como = async (r: object) => {
    falso.requestPermissionsAsync.mockResolvedValueOnce(r);
    return pedePermissao();
  };
  expect(await como({ status: 'undetermined', granted: false, canAskAgain: false })).toBe('falta');
  expect(await como({ granted: true })).toBe('sim');
  expect(await como({ granted: false, canAskAgain: true })).toBe('falta');
  expect(await como({ granted: false, canAskAgain: false })).toBe('bloqueada');
  expect(await como({ granted: false, canAskAgain: false, ios: { status: 3 } })).toBe('sim');
});

test('o toque que abriu o app conta, e aviso de outro lugar não', () => {
  const resposta = (data: object, actionIdentifier = 'padrao') => ({ actionIdentifier, notification: { request: { identifier: 'i', content: { data } } } });
  const vistos: Toque[] = [];
  falso.getLastNotificationResponse.mockReturnValueOnce(resposta({ tipo: 'lembrete', alvo: 'x', dia: '2026-12-27' }, 'ja_fiz'));
  ouveToques((t) => vistos.push(t));
  const [trata] = falso.addNotificationResponseReceivedListener.mock.calls[0];
  trata(resposta({ outra: 1 }));
  trata(resposta({ tipo: 'estudo', alvo: '', dia: '2026-12-28' }));
  expect(vistos).toEqual([
    { tipo: 'lembrete', alvo: 'x', dia: '2026-12-27', jaFiz: true },
    { tipo: 'estudo', alvo: '', dia: '2026-12-28', jaFiz: false },
  ]);
});

test('reagenda quando a precisão muda e mantém o canal disponível', async () => {
  const so = jest.replaceProperty(Platform, 'OS', 'android');
  falso.setNotificationChannelAsync.mockResolvedValue({});
  await acertaAvisos([a('1')], false);
  await acertaAvisos([a('1')], true);
  await acertaAvisos([a('1')], true);
  expect(falso.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  expect(falso.scheduleNotificationAsync.mock.calls[1][0].trigger.channelId).toBe('lembretes');
  so.restore();
});

test('no Android, canal que falha não impede de perguntar nem de marcar', async () => {
  const so = jest.replaceProperty(Platform, 'OS', 'android');
  falso.setNotificationChannelAsync.mockRejectedValue(new Error('canal'));
  falso.requestPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
  await expect(pedePermissao()).resolves.toBe('sim');
  await acertaAvisos([a('1')]);
  expect(falso.setNotificationChannelAsync.mock.calls.slice(0, 2)).toEqual([
    ['lembretes', { name: 'Lembretes', importance: 6 }],
    ['estudo', { name: 'Hora de estudar', importance: 5 }],
  ]);
  expect(falso.marcados.size).toBe(1);
  expect(falso.scheduleNotificationAsync.mock.calls[0][0].trigger).not.toHaveProperty('channelId');
  so.restore();
});

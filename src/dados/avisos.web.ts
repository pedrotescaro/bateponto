import type * as Celular from './avisos';

// No navegador não dá pra marcar um aviso pra depois. A tela diz isso em vez de fingir.
export const lePrecisao: typeof Celular.lePrecisao = async () => false;
export const pedePrecisao: typeof Celular.pedePrecisao = async () => false;
export const TEM_AVISO = false;
export const leQuer: typeof Celular.leQuer = async () => null;
export const guardaQuer: typeof Celular.guardaQuer = async () => {};
export const lePermissao: typeof Celular.lePermissao = async () => 'bloqueada';
export const pedePermissao: typeof Celular.pedePermissao = async () => 'bloqueada';
export const abreAjustes: typeof Celular.abreAjustes = async () => {};
export const acertaAvisos: typeof Celular.acertaAvisos = async () => {};
export const tiraDaBarra: typeof Celular.tiraDaBarra = async () => {};
export const ouveToques: typeof Celular.ouveToques = () => () => {};

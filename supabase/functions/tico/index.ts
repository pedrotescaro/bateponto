import { responder } from './handler.ts';

Deno.serve((req) => responder(req, (nome) => Deno.env.get(nome) ?? ''));

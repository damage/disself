import type { MessageContext } from "../contexts/message.js";
import type { Middleware, NextFn } from "../composer/composer.js";
import {
  defaultSessionKey,
  MemorySessionStorage,
  type SessionKeyFn,
  type SessionState,
  type SessionStorage,
} from "./session.js";

export type SceneStepHandler = (
  ctx: SceneMessageContext,
) => unknown | Promise<unknown>;

export interface Scene {
  id: string;
  steps: SceneStepHandler[];
  
  onEnter?: SceneStepHandler;
  
  onLeave?: SceneStepHandler;
}

export interface SceneApi {
  
  state: Record<string, unknown>;
  
  next(): Promise<void>;
  
  goto(step: number): Promise<void>;
  
  reenter(): Promise<void>;
  
  leave(opts?: { clear?: boolean }): Promise<void>;
  
  step: number;
  
  id: string;
}

export type SceneMessageContext = MessageContext & { scene: SceneApi };

export interface ScenesOptions {
  storage?: SessionStorage;
  key?: SessionKeyFn;
}

export class Scenes {
  private scenes = new Map<string, Scene>();
  private storage: SessionStorage;
  private keyFn: SessionKeyFn;

  constructor(opts: ScenesOptions = {}) {
    this.storage = opts.storage ?? new MemorySessionStorage();
    this.keyFn = opts.key ?? defaultSessionKey;
  }

  add(scene: Scene): this {
    this.scenes.set(scene.id, scene);
    return this;
  }

  middleware(): Middleware<MessageContext> {
    return async (ctx: MessageContext, next: NextFn): Promise<void> => {
      const key = this.keyFn(ctx);
      const session = (await this.storage.get(key)) ?? { data: {} };
      const sceneId = session.scene;
      const scene = sceneId ? this.scenes.get(sceneId) : undefined;
      const sceneData =
        sceneId && session.data[sceneId]
          ? (session.data[sceneId] as { step: number; state: Record<string, unknown> })
          : { step: 0, state: {} };

      let stepIndex = sceneData.step;
      const state = sceneData.state;
      const sceneCtx = ctx as SceneMessageContext;
      let leftEarly = false;

      const persist = async (): Promise<void> => {
        const next: SessionState = {
          scene: sceneCtx.scene?.id,
          data: { ...session.data },
        };
        if (sceneCtx.scene && sceneCtx.scene.id) {
          next.data[sceneCtx.scene.id] = {
            step: sceneCtx.scene.step,
            state: sceneCtx.scene.state,
          };
        }
        await this.storage.set(key, next);
      };

      const api: SceneApi = {
        id: sceneId ?? "",
        step: stepIndex,
        state,
        next: async () => {
          api.step = ++stepIndex;
          await persist();
        },
        goto: async (step) => {
          api.step = stepIndex = step;
          await persist();
        },
        reenter: async () => {
          if (!scene) return;
          await scene.steps[api.step]?.(sceneCtx);
        },
        leave: async (opts = {}) => {
          if (scene?.onLeave) await scene.onLeave(sceneCtx);
          delete session.data[scene?.id ?? ""];
          if (opts.clear) {
            await this.storage.delete(key);
          } else {
            await this.storage.set(key, { data: session.data });
          }
          leftEarly = true;
          
          (sceneCtx as { scene?: SceneApi }).scene = undefined;
        },
      };

      const enter = async (id: string, initial?: Record<string, unknown>): Promise<void> => {
        const target = this.scenes.get(id);
        if (!target) throw new Error(`Unknown scene: ${id}`);
        const fresh: SceneApi = {
          ...api,
          id,
          step: 0,
          state: initial ?? {},
        };
        Object.assign(api, fresh);
        session.scene = id;
        session.data[id] = { step: 0, state: api.state };
        await persist();
        if (target.onEnter) await target.onEnter(sceneCtx);
        if (!leftEarly) await target.steps[0]?.(sceneCtx);
      };

      sceneCtx.scene = scene
        ? Object.assign(api, { enter })
        : Object.assign(
            { ...api, id: "", step: 0, state: {} } as SceneApi,
            { enter },
          );

      if (scene && !leftEarly) {
        const handler = scene.steps[stepIndex];
        if (handler) {
          await handler(sceneCtx);
          await persist();
          return; 
        }
      }

      await next();
    };
  }
}

declare module "../contexts/message.js" {
  interface MessageContext {
    scene?: SceneApi & {
      enter: (id: string, initial?: Record<string, unknown>) => Promise<void>;
    };
  }
}

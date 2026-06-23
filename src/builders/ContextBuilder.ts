import type { Context } from '../models/Node.js';

export class ContextBuilder {
  private readonly ctx: Context = {};

  server(...servers: string[]): this {
    this.ctx['server'] = servers;
    return this;
  }

  world(...worlds: string[]): this {
    this.ctx['world'] = worlds;
    return this;
  }

  add(key: string, ...values: string[]): this {
    this.ctx[key] = values;
    return this;
  }

  build(): Context {
    return { ...this.ctx };
  }

  static empty(): Context {
    return {};
  }
}

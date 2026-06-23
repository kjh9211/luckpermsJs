import type { Node, NodeType, Context } from '../models/Node.js';

class NodeBuilderInstance {
  private _value = true;
  private _context: Context = {};
  private _expiry: number | null = null;

  constructor(
    private readonly _key: string,
    private readonly _type: NodeType,
  ) {}

  value(v: boolean): this {
    this._value = v;
    return this;
  }

  negate(): this {
    this._value = false;
    return this;
  }

  context(ctx: Context): this {
    this._context = { ...ctx };
    return this;
  }

  expiry(date: Date | number): this {
    this._expiry = date instanceof Date ? date.getTime() : date;
    return this;
  }

  build(): Node {
    return {
      key: this._key,
      type: this._type,
      value: this._value,
      context: { ...this._context },
      expiry: this._expiry,
    };
  }
}

export class NodeBuilder {
  static permission(key: string): NodeBuilderInstance {
    return new NodeBuilderInstance(key, 'permission');
  }

  static inheritance(groupName: string): NodeBuilderInstance {
    return new NodeBuilderInstance(`group.${groupName}`, 'inheritance');
  }

  static prefix(priority: number, text: string): NodeBuilderInstance {
    return new NodeBuilderInstance(`prefix.${priority}.${text}`, 'prefix');
  }

  static suffix(priority: number, text: string): NodeBuilderInstance {
    return new NodeBuilderInstance(`suffix.${priority}.${text}`, 'suffix');
  }

  static meta(key: string, value: string): NodeBuilderInstance {
    return new NodeBuilderInstance(`meta.${key}.${value}`, 'meta');
  }

  static weight(value: number): NodeBuilderInstance {
    return new NodeBuilderInstance(`weight.${value}`, 'weight');
  }

  static displayName(name: string): NodeBuilderInstance {
    return new NodeBuilderInstance(`displayname.${name}`, 'display_name');
  }
}

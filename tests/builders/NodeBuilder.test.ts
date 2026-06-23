import { describe, it, expect } from 'vitest';
import { NodeBuilder } from '../../src/builders/NodeBuilder.js';

describe('NodeBuilder', () => {
  it('creates a permission node', () => {
    const node = NodeBuilder.permission('dashboard.view').build();
    expect(node.key).toBe('dashboard.view');
    expect(node.type).toBe('permission');
    expect(node.value).toBe(true);
    expect(node.context).toEqual({});
    expect(node.expiry).toBeNull();
  });

  it('negate sets value to false', () => {
    const node = NodeBuilder.permission('admin.ban').negate().build();
    expect(node.value).toBe(false);
  });

  it('value() overrides default', () => {
    const node = NodeBuilder.permission('x').value(false).build();
    expect(node.value).toBe(false);
  });

  it('creates an inheritance node with group. prefix', () => {
    const node = NodeBuilder.inheritance('admin').build();
    expect(node.key).toBe('group.admin');
    expect(node.type).toBe('inheritance');
  });

  it('creates a prefix node', () => {
    const node = NodeBuilder.prefix(100, '[Admin]').build();
    expect(node.key).toBe('prefix.100.[Admin]');
    expect(node.type).toBe('prefix');
  });

  it('creates a suffix node', () => {
    const node = NodeBuilder.suffix(50, '-Dev').build();
    expect(node.key).toBe('suffix.50.-Dev');
    expect(node.type).toBe('suffix');
  });

  it('creates a meta node', () => {
    const node = NodeBuilder.meta('color', 'red').build();
    expect(node.key).toBe('meta.color.red');
    expect(node.type).toBe('meta');
  });

  it('context() is stored correctly', () => {
    const node = NodeBuilder.permission('fly').context({ world: ['creative'] }).build();
    expect(node.context).toEqual({ world: ['creative'] });
  });

  it('expiry with Date', () => {
    const d = new Date('2030-01-01');
    const node = NodeBuilder.permission('x').expiry(d).build();
    expect(node.expiry).toBe(d.getTime());
  });

  it('expiry with number', () => {
    const node = NodeBuilder.permission('x').expiry(9999).build();
    expect(node.expiry).toBe(9999);
  });

  it('build() returns a plain object (no shared state)', () => {
    const builder = NodeBuilder.permission('x').context({ server: ['s1'] });
    const a = builder.build();
    const b = builder.build();
    expect(a).not.toBe(b);
    expect(a.context).not.toBe(b.context);
  });
});

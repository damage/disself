import type { Client } from "../client.js";

export interface Plugin {
  name: string;
  
  install: (client: Client) => void | Promise<void>;
  
  uninstall?: (client: Client) => void | Promise<void>;
}

export class PluginRegistry {
  private plugins = new Map<string, Plugin>();

  constructor(private readonly client: Client) {}

  async use(plugin: Plugin): Promise<void> {
    if (this.plugins.has(plugin.name)) {
      throw new Error(`Plugin already registered: ${plugin.name}`);
    }
    await plugin.install(this.client);
    this.plugins.set(plugin.name, plugin);
  }

  async unuse(name: string): Promise<void> {
    const p = this.plugins.get(name);
    if (!p) return;
    if (p.uninstall) await p.uninstall(this.client);
    this.plugins.delete(name);
  }

  has(name: string): boolean {
    return this.plugins.has(name);
  }

  list(): string[] {
    return Array.from(this.plugins.keys());
  }
}

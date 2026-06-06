
export interface RawEmbed {
  title?: string;
  description?: string;
  url?: string;
  timestamp?: string;
  color?: number;
  footer?: { text: string; icon_url?: string };
  image?: { url: string };
  thumbnail?: { url: string };
  author?: { name: string; url?: string; icon_url?: string };
  fields?: { name: string; value: string; inline?: boolean }[];
}

export class EmbedBuilder {
  private data: RawEmbed = {};

  setTitle(title: string): this {
    this.data.title = title;
    return this;
  }
  setDescription(desc: string): this {
    this.data.description = desc;
    return this;
  }
  setUrl(url: string): this {
    this.data.url = url;
    return this;
  }
  setColor(color: number | `#${string}`): this {
    this.data.color =
      typeof color === "number" ? color : parseInt(color.slice(1), 16);
    return this;
  }
  setTimestamp(date: Date | string | number = Date.now()): this {
    const d = date instanceof Date ? date : new Date(date);
    this.data.timestamp = d.toISOString();
    return this;
  }
  setFooter(text: string, iconUrl?: string): this {
    this.data.footer = iconUrl ? { text, icon_url: iconUrl } : { text };
    return this;
  }
  setImage(url: string): this {
    this.data.image = { url };
    return this;
  }
  setThumbnail(url: string): this {
    this.data.thumbnail = { url };
    return this;
  }
  setAuthor(name: string, opts: { url?: string; iconUrl?: string } = {}): this {
    this.data.author = {
      name,
      ...(opts.url ? { url: opts.url } : {}),
      ...(opts.iconUrl ? { icon_url: opts.iconUrl } : {}),
    };
    return this;
  }
  addField(name: string, value: string, inline = false): this {
    if (!this.data.fields) this.data.fields = [];
    this.data.fields.push({ name, value, inline });
    return this;
  }
  toJSON(): RawEmbed {
    return { ...this.data };
  }
}

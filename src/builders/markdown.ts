

const ESC = /([\\*_`~|>#\-])/g;

export const Markdown = {
  escape(text: string): string {
    return text.replace(ESC, "\\$1");
  },
  bold(text: string): string {
    return `**${text}**`;
  },
  italic(text: string): string {
    return `*${text}*`;
  },
  underline(text: string): string {
    return `__${text}__`;
  },
  strikethrough(text: string): string {
    return `~~${text}~~`;
  },
  spoiler(text: string): string {
    return `||${text}||`;
  },
  code(text: string, lang = ""): string {
    return `\`\`\`${lang}\n${text}\n\`\`\``;
  },
  inlineCode(text: string): string {
    return `\`${text}\``;
  },
  quote(text: string): string {
    return text
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");
  },
  link(text: string, url: string): string {
    return `[${text}](${url})`;
  },
  user(id: string): string {
    return `<@${id}>`;
  },
  channel(id: string): string {
    return `<#${id}>`;
  },
  role(id: string): string {
    return `<@&${id}>`;
  },
  
  time(date: Date | number, style: "t" | "T" | "d" | "D" | "f" | "F" | "R" = "f"): string {
    const ts = Math.floor((date instanceof Date ? date.getTime() : date) / 1000);
    return `<t:${ts}:${style}>`;
  },
};

import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Handlebars from 'handlebars';
import { readdir, readFile } from 'node:fs/promises';
import { join, parse, resolve } from 'node:path';
import { EmailTemplate } from './mail.constants';

const TEMPLATES_DIR = resolve(process.cwd(), 'templates', 'emails');

/** Compiles the Handlebars templates once and renders them (strict: a missing variable throws). */
@Injectable()
export class MailRenderer implements OnModuleInit {
  private readonly hbs = Handlebars.create();
  private readonly templates = new Map<string, HandlebarsTemplateDelegate>();
  private readonly shared: Record<string, unknown>;

  constructor(config: ConfigService) {
    // injected in every email so the shared partials never hit a missing variable
    this.shared = {
      appName: config.getOrThrow<string>('MAIL_FROM_NAME'),
      appUrl: config.getOrThrow<string>('CORS_ORIGIN').replace(/\/$/, ''),
      year: new Date().getFullYear(),
    };
  }

  async onModuleInit() {
    for (const file of await readdir(join(TEMPLATES_DIR, 'partials'))) {
      const source = await readFile(join(TEMPLATES_DIR, 'partials', file), 'utf8');
      this.hbs.registerPartial(parse(file).name, source);
    }
    for (const file of await readdir(TEMPLATES_DIR, { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith('.hbs')) continue;
      const source = await readFile(join(TEMPLATES_DIR, file.name), 'utf8');
      this.templates.set(parse(file.name).name, this.hbs.compile(source, { strict: true }));
    }
  }

  render(template: EmailTemplate, context: Record<string, unknown>) {
    const compiled = this.templates.get(template);
    if (!compiled) throw new Error(`Email template "${template}" not found`);
    const html = compiled({ ...this.shared, ...context });
    return { html, text: toText(html) };
  }
}

/** Plain-text alternative: some clients (and spam filters) want one. */
const toText = (html: string) =>
  html
    .replace(/<(style|head)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|div|tr|h\d|li)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

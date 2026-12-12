import Phaser from 'phaser';
import { PALETTE } from '../data/palette';
import pixelFontJson from '../data/pixel-font.json';

interface GlyphData {
  advance: number;
  xoffset: number;
  yoffset: number;
  rows: string[];
}

interface PixelFontFile {
  lineHeight: number;
  glyphs: Record<string, GlyphData>;
}

const FONT_DATA = pixelFontJson as PixelFontFile;
const GLYPHS = FONT_DATA.glyphs;
const LINE_HEIGHT = FONT_DATA.lineHeight || 12;

let nextTexId = 1;

export interface PixelTextOptions {
  color?: string;
  shadow?: boolean;
  outline?: boolean;
  shadowColor?: string;
  wordWrapWidth?: number;
  align?: 'left' | 'center' | 'right';
  lineSpacing?: number;
  scale?: number;
}

function getGlyph(ch: string): GlyphData {
  return (
    GLYPHS[ch] ??
    GLYPHS['?'] ?? {
      advance: 6,
      xoffset: 0,
      yoffset: 0,
      rows: ['000000', '011100', '100010', '000100', '001000', '001000', '000000', '001000', '000000', '000000', '000000', '000000'],
    }
  );
}

function measureLineWidth(line: string): number {
  let w = 0;
  for (const ch of line) {
    w += getGlyph(ch).advance;
  }
  return w;
}

function wrapLines(text: string, maxWidth: number): string[] {
  const rawLines = text.split('\n');
  if (maxWidth <= 0) return rawLines;
  const out: string[] = [];
  for (const raw of rawLines) {
    if (!raw) {
      out.push('');
      continue;
    }
    let cur = '';
    let curW = 0;
    for (const ch of raw) {
      const adv = getGlyph(ch).advance;
      if (cur.length > 0 && curW + adv > maxWidth) {
        out.push(cur);
        cur = ch;
        curW = adv;
      } else {
        cur += ch;
        curW += adv;
      }
    }
    if (cur.length > 0) out.push(cur);
  }
  return out;
}

export class PixelText extends Phaser.GameObjects.Image {
  private texKey: string;
  private currentText: string;
  private currentColor: string;
  private shadow: boolean;
  private outline: boolean;
  private shadowColor: string;
  private wordWrapWidth: number;
  private align: 'left' | 'center' | 'right';
  private lineSpacing: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    opts: PixelTextOptions = {}
  ) {
    const texKey = `__pxtxt_${nextTexId++}`;
    super(scene, Math.round(x), Math.round(y), texKey);
    this.texKey = texKey;
    this.currentText = text;
    this.currentColor = opts.color ?? PALETTE.BONE_WHITE;
    this.shadow = opts.shadow ?? true;
    this.outline = opts.outline ?? true;
    this.shadowColor = opts.shadowColor ?? PALETTE.INK_BLACK;
    this.wordWrapWidth = opts.wordWrapWidth ?? 0;
    this.align = opts.align ?? 'center';
    this.lineSpacing = opts.lineSpacing ?? 2;

    this.renderGlyphs();
    this.setTexture(this.texKey);
    if (opts.scale && opts.scale > 1) {
      this.setScale(opts.scale);
    }
    scene.add.existing(this);
  }

  public setText(text: string): this {
    if (text === this.currentText) return this;
    this.currentText = text;
    this.renderGlyphs();
    return this;
  }

  public setColor(color: string): this {
    if (color === this.currentColor) return this;
    this.currentColor = color;
    this.renderGlyphs();
    return this;
  }

  private renderGlyphs(): void {
    const lines = wrapLines(this.currentText, this.wordWrapWidth);
    const lineWidths = lines.map(measureLineWidth);
    const pad = this.outline ? 2 : this.shadow ? 1 : 0;
    const contentW = Math.max(1, ...lineWidths);
    const rawW = contentW + pad;
    const rawH = Math.max(1, lines.length * LINE_HEIGHT + Math.max(0, lines.length - 1) * this.lineSpacing + pad);
    // 保持宽高为偶数，避免居中锚点落在半像素导致发糊
    const totalW = rawW % 2 === 0 ? rawW : rawW + 1;
    const totalH = rawH % 2 === 0 ? rawH : rawH + 1;

    let tex = this.scene.textures.exists(this.texKey)
      ? (this.scene.textures.get(this.texKey) as Phaser.Textures.CanvasTexture)
      : null;

    if (!tex) {
      tex = this.scene.textures.createCanvas(this.texKey, totalW, totalH);
    } else if (tex.width !== totalW || tex.height !== totalH) {
      tex.setSize(totalW, totalH);
    }
    if (!tex) return;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, totalW, totalH);

    const drawPass = (ox: number, oy: number, fill: string) => {
      ctx.fillStyle = fill;
      lines.forEach((line, li) => {
        const lw = lineWidths[li];
        let cursorX = ox;
        if (this.align === 'center') cursorX += Math.floor((contentW - lw) / 2);
        else if (this.align === 'right') cursorX += contentW - lw;
        const baseY = oy + li * (LINE_HEIGHT + this.lineSpacing);

        for (const ch of line) {
          const g = getGlyph(ch);
          for (let ry = 0; ry < g.rows.length; ry++) {
            const row = g.rows[ry];
            for (let rx = 0; rx < row.length; rx++) {
              if (row[rx] === '1') {
                ctx.fillRect(cursorX + g.xoffset + rx, baseY + g.yoffset + ry, 1, 1);
              }
            }
          }
          cursorX += g.advance;
        }
      });
    };

    const baseOff = this.outline ? 1 : 0;
    if (this.outline) {
      drawPass(0, 1, this.shadowColor);
      drawPass(2, 1, this.shadowColor);
      drawPass(1, 0, this.shadowColor);
      drawPass(1, 2, this.shadowColor);
    } else if (this.shadow) {
      drawPass(1, 1, this.shadowColor);
    }
    drawPass(baseOff, baseOff, this.currentColor);
    tex.refresh();

    this.setSize(totalW, totalH);
    this.updateDisplayOrigin();
  }

  public override destroy(fromScene?: boolean): void {
    const key = this.texKey;
    const sc = this.scene;
    super.destroy(fromScene);
    if (!fromScene && sc?.textures && sc.textures.exists(key)) {
      sc.textures.remove(key);
    }
  }
}

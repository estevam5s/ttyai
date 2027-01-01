import { Renderable, RGBA, TextAttributes, type OptimizedBuffer, type RenderableOptions, type RenderContext } from "@opentui/core"
import { extend } from "@opentui/solid"
import { logo } from "../logo"
import { tint } from "../theme/color"
import { useConfig } from "../config"
import { useTheme } from "../context/theme"

const NADA = RGBA.fromValues(0, 0, 0, 0)
export const LACA = RGBA.fromHex("#ff6a4a")
const GLIFOS = Array.from("アイウエオカキクケコサシスセソ01{}[]<>/$#*+=;:")

type Op = RenderableOptions<Renderable> & { fundo?: RGBA; tinta?: RGBA; animado?: boolean; so_mascara?: boolean; vao?: number }

/** Chuva de código, bem apagada, atrás da tela inicial. Para sozinha quando as animações estão desligadas. */
class ChuvaRenderable extends Renderable {
  private gotas: { x: number; y: number; v: number; n: number; s: number }[] = []
  private _fundo = NADA
  private _tinta = LACA
  private _vao = 100
  constructor(ctx: RenderContext, o: Op) {
    super(ctx, o)
    if (o.vao) this._vao = o.vao
    if (o.fundo) this._fundo = o.fundo
    if (o.tinta) this._tinta = o.tinta
    this.animado = o.animado ?? true
  }
  set fundo(v: RGBA) { this._fundo = v; this.requestRender() }
  set tinta(v: RGBA) { this._tinta = v; this.requestRender() }
  set vao(v: number) { this._vao = v; this.requestRender() }
  set animado(v: boolean) { this.animationFps = v ? 12 : undefined; this.requestRender() }
  private nova(y: number) {
    return { x: Math.floor(Math.random() * this.width), y, v: 0.18 + Math.random() * 0.42, n: 4 + Math.floor(Math.random() * 9), s: Math.floor(Math.random() * 97) }
  }
  protected override onAnimationTick(_d: number, ticks: number) {
    const alvo = Math.floor(this.width / 7)
    while (this.gotas.length < alvo) this.gotas.push(this.nova(Math.random() * this.height))
    this.gotas.length = Math.min(this.gotas.length, alvo)
    this.gotas = this.gotas.map((g) => (g.y - g.n > this.height || g.x >= this.width ? this.nova(-Math.random() * 8) : { ...g, y: g.y + g.v * ticks }))
    this.requestRender()
  }
  protected override renderSelf(b: OptimizedBuffer) {
    // Cai dos dois lados: no meio ficam o nome, o campo e as conversas.
    const ini = Math.floor((this.width - this._vao) / 2) - 3
    for (const g of this.gotas) {
      if (g.x > ini && g.x < this.width - ini) continue
      const topo = Math.floor(g.y)
      for (let i = 0; i < g.n; i++) {
        const y = topo - i
        if (y < 0 || y >= this.height) continue
        // Só glifos de uma coluna: os de duas quebrariam o alinhamento da grade.
        const c = GLIFOS[15 + ((g.s + y * 7 + (i === 0 ? topo : 0)) % (GLIFOS.length - 15))]!
        b.setCellWithAlphaBlending(this.screenX + g.x, this.screenY + y, c, tint(this._fundo, this._tinta, i === 0 ? 0.42 : 0.2 * (1 - i / g.n)), NADA)
      }
    }
  }
}

const LARG = Math.max(...logo.left.map((l) => l.length)) + 1 + Math.max(...logo.right.map((l) => l.length))
const ALT = logo.left.length
const MASC = Math.max(...logo.left.map((l) => l.length))

/** O ninja entra coluna por coluna, pisca e recebe um brilho de tempos em tempos. */
class LogoVivoRenderable extends Renderable {
  private t = 0
  private _fundo = NADA
  private _tinta = LACA
  private _animado = true
  private soMascara = false
  constructor(ctx: RenderContext, o: Op) {
    super(ctx, { ...o, width: LARG, height: ALT })
    if (o.so_mascara) this.so_mascara = true
    if (o.fundo) this._fundo = o.fundo
    if (o.tinta) this._tinta = o.tinta
    this.animado = o.animado ?? true
  }
  set fundo(v: RGBA) { this._fundo = v; this.requestRender() }
  set tinta(v: RGBA) { this._tinta = v; this.requestRender() }
  set so_mascara(v: boolean) { this.soMascara = v; this.width = v ? MASC : LARG; this.requestRender() }
  set animado(v: boolean) { this._animado = v; this.animationFps = v ? 24 : undefined; this.requestRender() }
  protected override onAnimationTick(d: number) { this.t += d; this.requestRender() }
  protected override renderSelf(b: OptimizedBuffer) {
    const t = this._animado ? this.t : 1e6
    const frente = (t / 650) * (LARG + 6)
    const brilho = this._animado ? ((t % 5200) / 1100) * (LARG + 16) - 8 : -99
    const piscando = this._animado && t > 1200 && t % 3700 > 3560
    const meio = logo.left[0]!.length
    for (let y = 0; y < ALT; y++) {
      const linha = logo.left[y]!.padEnd(meio) + (this.soMascara ? "" : " " + (logo.right[y] ?? ""))
      for (let x = 0; x < linha.length; x++) {
        if (x > frente) break
        let c = linha[x]!
        if (c === " ") continue
        const mascara = x < meio
        // olhos: a seta e o cursor da segunda linha da máscara
        if (piscando && mascara && y === 2 && x > 1 && x < 9) c = c === "_" ? " " : c === "█" ? c : "▀"
        const cor = mascara ? LACA : this._tinta
        const perto = Math.max(0, 1 - Math.abs(x + y - brilho) / 5)
        const entrada = Math.min(1, Math.max(0.25, (frente - x) / 8))
        const fg = tint(tint(this._fundo, cor, entrada), RGBA.fromInts(255, 255, 255), perto * 0.6)
        if (c === "_") b.setCell(this.screenX + x, this.screenY + y, " ", fg, tint(this._fundo, cor, 0.25))
        else b.setCell(this.screenX + x, this.screenY + y, c, fg, NADA, mascara ? 0 : TextAttributes.BOLD)
      }
    }
  }
}

extend({ chuva_codigo: ChuvaRenderable, logo_vivo: LogoVivoRenderable })
declare module "@opentui/solid" {
  interface OpenTUIComponents {
    chuva_codigo: typeof ChuvaRenderable
    logo_vivo: typeof LogoVivoRenderable
  }
}

export function Chuva(props: { vao: number }) {
  const tema = useTheme()
  const c = useConfig()
  return (
    <box position="absolute" left={0} top={0} width="100%" height="100%" zIndex={0}>
      <chuva_codigo vao={props.vao} width="100%" height="100%" fundo={tema.background.base} tinta={LACA} animado={c.data.animations ?? true} />
    </box>
  )
}

export function LogoVivo() {
  const tema = useTheme()
  const c = useConfig()
  return <logo_vivo fundo={tema.background.base} tinta={tema.text.base} animado={c.data.animations ?? true} />
}

/** Só a máscara, para o cabeçalho. */
export function Mascara() {
  const tema = useTheme()
  const c = useConfig()
  return <logo_vivo so_mascara fundo={tema.background.base} tinta={tema.text.base} animado={c.data.animations ?? true} />
}

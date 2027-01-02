# Bytes e dados binários

Texto é `String`; dado cru é `bytes`. A passagem entre os dois é sempre explícita. `adopt Arcane.Bytes`.

```aft
adopt Arcane.Bytes as Bytes

// '>' é a ordem da rede (byte maior primeiro); '<' é a do processador comum.
quadro := Bytes.empacotar(">u16 u32", 7, 1500)
assert Bytes.hex(quadro) is "0007000005dc"
assert Bytes.tamanho(">u16 u32") is 6

tipo, valor := Bytes.desempacotar(">u16 u32", quadro)
assert tipo is 7 and valor is 1500

texto := Bytes.de_texto("maçã")
assert Bytes.tamanho(texto) is 6          // 'ç' e 'ã' ocupam dois bytes cada
assert Bytes.para_texto(texto) is "maçã"
assert Bytes.de_hex("6f6c61") is Bytes.de_texto("ola")
```

- `desempacotar` exige o tamanho exato: sobrando ou faltando byte, é erro.
- `janela(dados, a, b)` olha um pedaço sem copiar; `fatiar` copia.
- `ler(dados)` devolve um cursor que anda pelo bloco, sem contar índice à mão. `escrever()` é o contrário.
- `despejo(dados)` imprime o hexdump, para quando o protocolo não bate.
- Senha, código e assinatura se comparam com `igual_em_tempo_fixo`, nunca com `is`.
- Arquivo: `read_bytes` e `append_bytes` de `Arcane.IO`. Texto com codificação estranha: `para_texto(d, "latin-1")`.

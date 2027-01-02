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

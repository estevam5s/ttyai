# Blueprints, records, enums e traits

## Blueprint: estado que muda

```aft
blueprint Conta:
    saldo := 0

    action setup(dono):
        self.dono := dono

    action depositar(valor):
        given valor smaller_eq 0:
            trigger "o valor precisa ser positivo"
        self.saldo += valor
        yield self.saldo

blueprint Especial extends Conta:
    action setup(dono, limite := 500):
        root.setup(dono)
        self.limite := limite

c := spawn Especial("Ana", 500)
assert c.depositar(100) is 100
assert c.dono is "Ana" and c.limite is 500
```

O construtor se chama `setup`. Dentro do método, sempre `self.campo`. `root` é o `super`.

## Record: valor que não muda

```aft
record Ponto:
    x: Integer
    y: Integer

p := Ponto(1, 2)
q := p with {"x": 9}
assert q.x is 9 and p.x is 1
assert Ponto(1, 2) is p
monitor:
    p.x := 5
    assert no
handle Error as e:
    out e.message
```

Record se cria sem `spawn` e se compara pelo conteúdo. Alterar um campo é erro: use `with`.

## Enum

```aft
enum Estado:
    Aberto
    Pago := "pago"

e := Estado.Pago
assert e is Estado.Pago and e.value is "pago"
```

## Trait: o contrato

```aft
trait Desenhavel:
    action desenhar()

blueprint Circulo extends Desenhavel:
    action desenhar():
        yield "o"

assert (spawn Circulo()).desenhar() is "o"
```

## Tipo com regra

```aft
type Positivo := Integer where valor bigger 0
action metade(n: Positivo) -> Integer:
    yield n ~/ 2
entrada := [10, -1]
assert metade(entrada[0]) is 5
monitor:
    metade(entrada[1])
    assert no
handle TypeError as e:
    out "recusado antes de entrar na ação"
```

Escolha: dado que viaja é `record`; coisa com vida própria é `blueprint`; conjunto fechado de opções é `enum`.

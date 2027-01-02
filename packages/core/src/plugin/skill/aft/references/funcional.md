# Pipelines, streams e coleções

```aft
xs := [1, 2, 3, 4]
dobros := xs >> sift x: x bigger 1 >> morph x: x * 2
assert dobros is [4, 6, 8]
total := xs >> distill soma, x: soma + x 0
assert total is 10
pares := [x cycle x in xs given x % 2 is 0]
assert pares is [2, 4]
```

`sift` filtra, `morph` transforma, `distill` reduz. O valor inicial do `distill` vem **depois** do corpo. Se vai usar o resultado numa conta, ponha parênteses: `(xs >> distill a, v: a + v 0) / len(xs)`.

Dentro de `lambda`, um pipeline ou um ternário precisa de parênteses: `lambda x: (x given x bigger 0 otherwise 0)`.

## Stream: um valor por vez

```aft
stream action naturais():
    n := 1
    persist yes:
        emit n
        n += 1

assert naturais().map(lambda n: n * n).take(3) is [1, 4, 9]
```

## Listas e vaults

```aft
xs := [3, 1, 2]
xs.append(9)
assert sorted(xs) is [1, 2, 3, 9]
assert sorted(["bb", "a"], chave := lambda t: len(t)) is ["a", "bb"]
assert xs[1:3] is [1, 2]
v := {"a": 1}
v["b"] := 2
delete v["a"]
assert v.keys() is ["b"] and len(v) is 1
assert {...v, "c": 3} is {"b": 2, "c": 3}
assert [...xs, 7][-1] is 7
```

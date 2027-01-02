adopt Arcane.Concurrent as C

async action buscar(n):
    yield n * 2

assert await buscar(4) is 8

quadrados := C.map(lambda n: n * n, [1, 2, 3], prazo := 5)
assert quadrados is [1, 4, 9]

visitas := C.contador(0)
C.para_cada(lambda _: visitas.somar(1), range(0, 50))
assert visitas.valor() is 50

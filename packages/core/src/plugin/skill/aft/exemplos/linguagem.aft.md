action ler(v):
    match v:
        point 0:
            yield "zero"
        point Integer as n when n bigger 100:
            yield "grande"
        point [a, b]:
            yield $"par {a} {b}"
        point {"tipo": t}:
            yield t
        default:
            yield "outro"

assert ler(500) is "grande" and ler([1, 2]) is "par 1 2" and ler({"tipo": "x"}) is "x"

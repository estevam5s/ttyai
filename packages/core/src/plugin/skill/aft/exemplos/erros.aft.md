adopt Arcane.IO as IO

action ler_numero(texto):
    monitor:
        yield int(texto)
    handle Error as e:
        yield void

assert ler_numero("12") is 12
assert ler_numero("doze") is void

monitor:
    trigger "saldo insuficiente"
handle TriggerError as e:
    assert e.message is "saldo insuficiente"
ensure:
    out "sempre roda"

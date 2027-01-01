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
